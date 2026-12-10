import { clearSession, getSession, setSession } from './api-session';

export type TipTapNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TipTapNode[];
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
  text?: string;
};

export type TipTapDoc = {
  type: 'doc';
  content: TipTapNode[];
};

export const EMPTY_TIPTAP_DOC: TipTapDoc = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
};

export type CourseTopic = 'reproductive' | 'menstrual' | 'maternal' | 'child' | 'nutrition';

export type CourseSummary = {
  id: string;
  slug: string;
  topic: CourseTopic;
  titleEn: string;
  titleSw: string;
  summaryEn: string;
  summarySw: string;
  coverImageUrl: string;
  coverAltEn: string;
  coverAltSw: string;
  estimatedMinutes: number;
  reviewStatus: 'pending' | 'reviewed' | 'archived';
  published: boolean;
  lessonCount?: number;
  lessons?: LessonSummary[];
  createdAt: string;
};

export type LessonSummary = {
  id: string;
  courseId?: string;
  slug: string;
  orderIndex: number;
  titleEn: string;
  titleSw: string;
  summaryEn: string;
  summarySw: string;
  estimatedMinutes: number;
  contentEn?: TipTapDoc;
  contentSw?: TipTapDoc;
};

export type PublicCourseDetail = CourseSummary & {
  lessons: LessonSummary[];
};

export type PublicLessonDetail = {
  course: {
    id: string;
    slug: string;
    topic: CourseTopic;
    titleEn: string;
    titleSw: string;
    reviewStatus: 'pending' | 'reviewed' | 'archived';
  };
  lesson: LessonSummary & { contentEn: TipTapDoc; contentSw: TipTapDoc };
  prevLesson: { slug: string; titleEn: string; titleSw: string } | null;
  nextLesson: { slug: string; titleEn: string; titleSw: string } | null;
};

export function getSautiApiUrl(): string {
  const configured = import.meta.env['VITE_SAUTI_API_URL'] as string | undefined;
  return (configured?.trim() || 'http://localhost:3001').replace(/\/+$/, '');
}

export function resolveMediaUrl(url: string): string {
  if (!url) return '';
  if (
    url.startsWith('/content/media/') ||
    url.startsWith('/care/images/') ||
    url.startsWith('/content/covers/') ||
    url.startsWith('/public/care/images/') ||
    url.startsWith('/photos/')
  ) {
    return `${getSautiApiUrl()}${url}`;
  }
  return url;
}

/** An error response from the API, keeping its status and machine-readable code. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type SessionTokens = { accessToken: string; refreshToken: string; user: { id: string; email: string } };

let refreshing: Promise<string | null> | null = null;

/**
 * Trades the refresh token for a new access token. Concurrent callers share one
 * request, because the API rotates refresh tokens and a second use would fail.
 */
export function refreshAccessToken(): Promise<string | null> {
  refreshing ??= (async () => {
    const session = getSession();
    if (!session) return null;
    try {
      const res = await fetch(`${getSautiApiUrl()}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: session.refreshToken }),
      });
      if (!res.ok) {
        // Another tab may have rotated the token first; keep its newer session.
        if ((res.status === 401 || res.status === 400) && getSession()?.refreshToken === session.refreshToken) {
          clearSession();
        }
        return getSession()?.accessToken ?? null;
      }
      const next = (await res.json()) as SessionTokens;
      // Signed out (or switched account) while this was in flight: don't bring the old
      // session back, and revoke the token we were just given.
      if (getSession()?.refreshToken !== session.refreshToken) {
        revokeRefreshToken(next.refreshToken);
        return getSession()?.accessToken ?? null;
      }
      setSession(next);
      return next.accessToken;
    } catch {
      return null;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

async function toApiError(res: Response): Promise<ApiError> {
  let message = `Request failed (${res.status})`;
  let code: string | undefined;
  try {
    const body = (await res.json()) as { message?: string | string[]; code?: string };
    if (Array.isArray(body.message)) message = body.message[0] ?? message;
    else if (typeof body.message === 'string') message = body.message;
    if (typeof body.code === 'string') code = body.code;
  } catch {
    // ignore non-json error bodies
  }
  return new ApiError(res.status, message, code);
}

/**
 * Calls the API. `auth: true` sends the signed-in user's access token; an explicit
 * `token` is also accepted. An expired token is refreshed once and the call retried.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestInit & { token?: string; auth?: boolean } = {},
): Promise<T> {
  const { token, auth, headers, ...rest } = options;
  const bearer = auth ? getSession()?.accessToken : token;
  if (auth && !bearer) throw new ApiError(401, 'Sign in to continue.');

  const send = (accessToken?: string) => {
    const reqHeaders = new Headers(headers);
    if (accessToken) reqHeaders.set('Authorization', `Bearer ${accessToken}`);
    if (rest.body && !(rest.body instanceof FormData) && !reqHeaders.has('Content-Type')) {
      reqHeaders.set('Content-Type', 'application/json');
    }
    return fetch(`${getSautiApiUrl()}${path}`, { ...rest, headers: reqHeaders });
  };

  let res = await send(bearer);
  if (res.status === 401 && bearer && getSession()) {
    const fresh = await refreshAccessToken();
    if (fresh) res = await send(fresh);
  }
  if (!res.ok) throw await toApiError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// ---- Accounts ----

export async function loginSautiApi(email: string, password: string) {
  return apiRequest<SessionTokens>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function registerAccount(payload: {
  email: string;
  password: string;
  birthDate: string;
  language: 'en' | 'sw';
  displayName?: string;
}) {
  return apiRequest<{ message: string; devOtp?: string }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ ...payload, acceptTerms: true }),
  });
}

export async function verifyEmailCode(email: string, code: string) {
  return apiRequest<SessionTokens>('/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ email, code }),
  });
}

export async function resendEmailCode(email: string) {
  return apiRequest<{ message: string; devOtp?: string }>('/auth/resend-otp', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function requestPasswordReset(email: string) {
  return apiRequest<{ message: string }>('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function resetPasswordWithToken(email: string, token: string, newPassword: string) {
  return apiRequest<{ success: boolean }>('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ email, token, newPassword }),
  });
}

/** Full-page navigation target that starts Google sign-in on the API. */
export function googleSignInUrl(next: string): string {
  return `${getSautiApiUrl()}/auth/google?next=${encodeURIComponent(next)}`;
}

/** Signs in with the tokens the API issued and makes them the browser session. */
export function startSession(tokens: SessionTokens): void {
  setSession(tokens);
}

/**
 * Ends the session on this device at once, then revokes its refresh token on the API so it
 * can't be reused (for example on a shared phone). The revoke is best-effort and never blocks
 * sign-out; `keepalive` lets it finish even if the page navigates away.
 */
export function signOut(): void {
  const refreshToken = getSession()?.refreshToken;
  clearSession();
  if (refreshToken) revokeRefreshToken(refreshToken);
}

/**
 * Signs out on every device: the API revokes all of this account's refresh tokens, so other
 * devices are signed out within 15 minutes (when their access token expires). Unlike
 * `signOut`, this waits for the API and throws if it fails, so the user is never told it
 * worked when it didn't; this device's session is only cleared after success.
 */
export async function signOutEverywhere(): Promise<void> {
  await apiRequest<void>('/auth/logout-all', { method: 'POST', auth: true });
  clearSession();
}

function revokeRefreshToken(refreshToken: string): void {
  void fetch(`${getSautiApiUrl()}/auth/logout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
    keepalive: true,
  }).catch(() => undefined);
}

export async function fetchPublicCourses(topic?: string): Promise<CourseSummary[]> {
  const qs = topic ? `?topic=${encodeURIComponent(topic)}` : '';
  return apiRequest<CourseSummary[]>(`/courses${qs}`);
}

export async function fetchPublicCourse(slug: string): Promise<PublicCourseDetail> {
  return apiRequest<PublicCourseDetail>(`/courses/${encodeURIComponent(slug)}`);
}

export async function fetchPublicLesson(
  courseSlug: string,
  lessonSlug: string,
): Promise<PublicLessonDetail> {
  return apiRequest<PublicLessonDetail>(
    `/courses/${encodeURIComponent(courseSlug)}/lessons/${encodeURIComponent(lessonSlug)}`,
  );
}

export async function fetchMyApiRoles() {
  return apiRequest<{ roles: string[] }>('/auth/me/roles', { auth: true });
}

export async function fetchAdminCourses(token: string): Promise<CourseSummary[]> {
  return apiRequest<CourseSummary[]>('/admin/courses', { token });
}

export async function createAdminCourse(token: string, payload: Record<string, unknown>) {
  return apiRequest<CourseSummary>('/admin/courses', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export async function updateAdminCourse(
  token: string,
  id: string,
  payload: Record<string, unknown>,
) {
  return apiRequest<CourseSummary>(`/admin/courses/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
  });
}

export async function reviewAdminCourse(
  token: string,
  id: string,
  payload: { reviewStatus: 'pending' | 'reviewed' | 'archived'; published?: boolean },
) {
  return apiRequest<CourseSummary>(`/admin/courses/${encodeURIComponent(id)}/review`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminCourse(token: string, id: string) {
  return apiRequest<{ success: boolean }>(`/admin/courses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export async function createAdminLesson(
  token: string,
  courseId: string,
  payload: Record<string, unknown>,
) {
  return apiRequest<LessonSummary>(`/admin/courses/${encodeURIComponent(courseId)}/lessons`, {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export async function updateAdminLesson(
  token: string,
  lessonId: string,
  payload: Record<string, unknown>,
) {
  return apiRequest<LessonSummary>(`/admin/lessons/${encodeURIComponent(lessonId)}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
  });
}

export async function reorderAdminLessons(token: string, courseId: string, lessonIds: string[]) {
  return apiRequest<{ success: boolean }>(
    `/admin/courses/${encodeURIComponent(courseId)}/lessons/reorder`,
    {
      method: 'PATCH',
      token,
      body: JSON.stringify({ lessonIds }),
    },
  );
}

export async function deleteAdminLesson(token: string, lessonId: string) {
  return apiRequest<{ success: boolean }>(`/admin/lessons/${encodeURIComponent(lessonId)}`, {
    method: 'DELETE',
    token,
  });
}

export async function uploadContentMedia(
  token: string,
  file: File,
  meta?: { altEn?: string; altSw?: string; captionEn?: string; captionSw?: string },
) {
  const form = new FormData();
  form.append('file', file);
  if (meta?.altEn) form.append('altEn', meta.altEn);
  if (meta?.altSw) form.append('altSw', meta.altSw);
  if (meta?.captionEn) form.append('captionEn', meta.captionEn);
  if (meta?.captionSw) form.append('captionSw', meta.captionSw);

  return apiRequest<{
    id: string;
    url: string;
    mimeType: string;
    sizeBytes: number;
    altEn?: string;
    altSw?: string;
    captionEn?: string;
    captionSw?: string;
  }>('/admin/content/media', { method: 'POST', token, auth: !token, body: form });
}

export type ContentMediaItem = {
  id: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  altEn: string;
  altSw: string;
  captionEn: string;
  captionSw: string;
  createdAt: string;
};

export type CareImageItem = {
  filename: string;
  url: string;
  staticUrl: string;
  mimeType: string;
  sizeBytes: number;
  titleEn: string;
  titleSw: string;
  altEn: string;
  altSw: string;
  provider: string;
  license: string;
};

export async function fetchContentMediaLibrary(token?: string): Promise<ContentMediaItem[]> {
  return apiRequest<ContentMediaItem[]>('/admin/content/media', { token, auth: !token });
}

export async function deleteContentMedia(id: string, token?: string) {
  return apiRequest<{ success: boolean }>(`/admin/content/media/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
    auth: !token,
  });
}

export async function fetchCareImageLibrary(): Promise<CareImageItem[]> {
  return apiRequest<CareImageItem[]>('/care/images');
}

export async function uploadArticleCover(file: File, token?: string) {
  const form = new FormData();
  form.append('file', file);
  return apiRequest<{ filename: string; url: string; mimeType: string; sizeBytes: number }>(
    '/admin/content/covers',
    { method: 'POST', token, auth: !token, body: form },
  );
}

// ---- Articles & Pregnancy Weeks ----

export type ArticleReference = {
  organization: string;
  title: string;
  url: string;
  accessed_on?: string;
};

export type PublicArticle = {
  id: string;
  articleCode?: string | null;
  slug: string;
  topic: CourseTopic;
  category: string;
  subcategory: string;
  lifeStage: string;
  titleEn: string;
  titleSw: string;
  summaryEn: string;
  summarySw: string;
  bodyEn: string[];
  bodySw: string[];
  contentMarkdownEn: string;
  contentMarkdownSw: string;
  coverImageUrl: string;
  coverImageFilename: string;
  imageSourceUrl: string;
  imageProvider: string;
  imageLicense: string;
  imageLicenseUrl: string;
  imageAltEn: string;
  imageAltSw: string;
  readingTimeMinutes: number;
  references: ArticleReference[];
  disclaimerEn: string;
  disclaimerSw: string;
  status: string;
  reviewStatus: 'pending' | 'reviewed' | 'archived';
  createdAt: string;
};

export type ApiPregnancyWeek = {
  week: number;
  titleEn: string;
  titleSw: string;
  summaryEn: string;
  summarySw: string;
  tipsEn: string[];
  tipsSw: string[];
  reviewStatus: string;
};

export async function fetchPublicArticles(filters?: {
  topic?: string;
  category?: string;
  lifeStage?: string;
  tag?: string;
}): Promise<PublicArticle[]> {
  const params = new URLSearchParams();
  if (filters?.topic) params.set('topic', filters.topic);
  if (filters?.category) params.set('category', filters.category);
  if (filters?.lifeStage) params.set('lifeStage', filters.lifeStage);
  if (filters?.tag) params.set('tag', filters.tag);
  const qs = params.toString();
  return apiRequest<PublicArticle[]>(`/content/articles${qs ? `?${qs}` : ''}`);
}

export async function fetchPublicArticle(slug: string): Promise<PublicArticle> {
  return apiRequest<PublicArticle>(`/content/articles/${encodeURIComponent(slug)}`);
}

export async function fetchPregnancyWeeks(): Promise<ApiPregnancyWeek[]> {
  return apiRequest<ApiPregnancyWeek[]>('/content/pregnancy-weeks');
}

export async function fetchAdminArticles(token?: string): Promise<PublicArticle[]> {
  return apiRequest<PublicArticle[]>('/admin/content/articles', { token, auth: !token });
}

export async function createAdminArticle(payload: Record<string, unknown>, token?: string) {
  return apiRequest<PublicArticle>('/admin/content/articles', {
    method: 'POST',
    token,
    auth: !token,
    body: JSON.stringify(payload),
  });
}

export async function updateAdminArticle(
  id: string,
  payload: Record<string, unknown>,
  token?: string,
) {
  return apiRequest<PublicArticle>(`/admin/content/articles/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    token,
    auth: !token,
    body: JSON.stringify(payload),
  });
}

export async function reviewAdminArticle(
  id: string,
  reviewStatus: 'pending' | 'reviewed' | 'archived',
  token?: string,
) {
  return apiRequest<PublicArticle>(`/admin/content/articles/${encodeURIComponent(id)}/review`, {
    method: 'PATCH',
    token,
    auth: !token,
    body: JSON.stringify({ reviewStatus }),
  });
}

export async function deleteAdminArticle(id: string, token?: string) {
  return apiRequest<{ success: boolean }>(`/admin/content/articles/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
    auth: !token,
  });
}

// ---- Consented Referrals ----

export type ApiReferral = {
  id: string;
  facilityId: string;
  summaryText: string;
  recordIds: string[];
  consentedAt: string;
  createdAt: string;
};

export async function fetchMyReferrals(): Promise<ApiReferral[]> {
  return apiRequest<ApiReferral[]>('/referrals', { auth: true });
}

export async function createConsentedReferral(payload: {
  facilityId: string;
  recordIds: string[];
  explicitConsent: true;
}): Promise<ApiReferral> {
  return apiRequest<ApiReferral>('/referrals', {
    method: 'POST',
    auth: true,
    body: JSON.stringify(payload),
  });
}

export type ContactTopic = 'general' | 'partnership' | 'feedback' | 'support';

export type ContactMessageRecord = {
  id: string;
  name: string;
  email: string;
  topic: ContactTopic;
  organization: string;
  message: string;
  language: 'en' | 'sw';
  status: 'new' | 'reviewed' | 'archived';
  createdAt: string;
};

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  topic: ContactTopic;
  organization?: string;
  message: string;
  language: 'en' | 'sw';
  website?: string;
}) {
  return apiRequest<{ id: string; status: string; autoReplySent?: boolean; createdAt?: string }>(
    '/contact',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function fetchAdminContactMessages(
  token: string,
  status?: 'new' | 'reviewed' | 'archived',
): Promise<ContactMessageRecord[]> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return apiRequest<ContactMessageRecord[]>(`/admin/contact${qs}`, { token });
}

export async function updateAdminContactStatus(
  token: string,
  id: string,
  status: 'new' | 'reviewed' | 'archived',
) {
  return apiRequest<ContactMessageRecord>(`/admin/contact/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ status }),
  });
}

export async function replyAdminContactMessage(
  token: string,
  id: string,
  replyMessage: string,
) {
  return apiRequest<{ success: boolean }>(`/admin/contact/${encodeURIComponent(id)}/reply`, {
    method: 'POST',
    token,
    body: JSON.stringify({ replyMessage }),
  });
}
