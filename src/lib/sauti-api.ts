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

const TOKEN_STORAGE_KEY = 'sauti_api_admin_token';

// Local development falls back to the API's default port. Production builds never do:
// without VITE_SAUTI_API_URL there is no courses API, and callers show their local content instead.
const DEV_API_URL = 'http://localhost:3001';

export function getSautiApiUrl(): string {
  const configured = (import.meta.env['VITE_SAUTI_API_URL'] as string | undefined)?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  return import.meta.env.DEV ? DEV_API_URL : '';
}

export function isSautiApiConfigured(): boolean {
  return getSautiApiUrl() !== '';
}

export class SautiApiUnavailableError extends Error {
  constructor() {
    super('The Sauti content service is not available.');
    this.name = 'SautiApiUnavailableError';
  }
}

export function resolveMediaUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('/content/media/')) {
    return isSautiApiConfigured() ? `${getSautiApiUrl()}${url}` : '';
  }
  return url;
}

export function getStoredAdminToken(): string {
  if (typeof window === 'undefined') return '';
  return window.sessionStorage.getItem(TOKEN_STORAGE_KEY) ?? '';
}

export function setStoredAdminToken(token: string): void {
  if (typeof window === 'undefined') return;
  if (!token) window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  else window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
}

async function apiRequest<T>(
  path: string,
  options: RequestInit & { token?: string } = {},
): Promise<T> {
  if (!isSautiApiConfigured()) throw new SautiApiUnavailableError();
  const { token, headers, ...rest } = options;
  const reqHeaders = new Headers(headers);
  if (token) reqHeaders.set('Authorization', `Bearer ${token}`);
  if (rest.body && !(rest.body instanceof FormData) && !reqHeaders.has('Content-Type')) {
    reqHeaders.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${getSautiApiUrl()}${path}`, {
    ...rest,
    headers: reqHeaders,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = (await res.json()) as { message?: string | string[] };
      if (Array.isArray(errBody.message)) message = errBody.message[0] ?? message;
      else if (typeof errBody.message === 'string') message = errBody.message;
    } catch {
      // ignore non-json error bodies
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export async function fetchPublicCourses(topic?: string): Promise<CourseSummary[]> {
  if (!isSautiApiConfigured()) return [];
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

export async function loginSautiApi(email: string, password: string) {
  return apiRequest<{ accessToken: string; refreshToken: string; user: { id: string; email: string } }>(
    '/auth/login',
    { method: 'POST', body: JSON.stringify({ email, password }) },
  );
}

export async function fetchMyApiRoles(token: string) {
  return apiRequest<{ roles: string[] }>('/auth/me/roles', { token });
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

  return apiRequest<{ id: string; url: string; mimeType: string; sizeBytes: number }>(
    '/admin/content/media',
    { method: 'POST', token, body: form },
  );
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
