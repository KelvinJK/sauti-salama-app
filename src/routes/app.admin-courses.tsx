import { useMemo, useRef, useState, type FormEvent } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Eye,
  FileText,
  ImagePlus,
  Images,
  Loader2,
  LogOut,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageTitle } from '@/components/app/AppShell';
import { useAppAuth } from '@/components/app/AuthProvider';
import { RichContentRenderer } from '@/components/editor/RichContentRenderer';
import {
  SautiRichEditor,
  type MediaGalleryChoice,
} from '@/components/editor/SautiRichEditor';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useAppText } from '@/lib/app-copy';
import {
  extractParagraphsFromTipTap,
  parseRichOrMarkdownToTipTap,
} from '@/lib/learning';
import {
  EMPTY_TIPTAP_DOC,
  createAdminArticle,
  createAdminCourse,
  createAdminLesson,
  deleteAdminArticle,
  deleteAdminCourse,
  deleteAdminLesson,
  deleteContentMedia,
  fetchAdminArticles,
  fetchAdminCourses,
  fetchCareImageLibrary,
  fetchContentMediaLibrary,
  fetchMyApiRoles,
  loginSautiApi,
  reorderAdminLessons,
  resolveMediaUrl,
  reviewAdminArticle,
  reviewAdminCourse,
  signOut,
  startSession,
  updateAdminArticle,
  updateAdminCourse,
  updateAdminLesson,
  uploadArticleCover,
  uploadContentMedia,
  type CourseSummary,
  type CourseTopic,
  type LessonSummary,
  type PublicArticle,
  type TipTapDoc,
} from '@/lib/sauti-api';
import { appSeo as seo } from '@/lib/seo';

export const Route = createFileRoute('/app/admin-courses')({
  staticData: { sitemap: false },
  head: () =>
    seo(
      'Learning & Photo Authoring Studio',
      'Admin & clinician WYSIWYG course, article, and photo studio.',
    ),
  component: LearningAuthoringStudio,
});

const topics: CourseTopic[] = ['reproductive', 'menstrual', 'maternal', 'child', 'nutrition'];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function CoverPhotoField({
  coverUrl,
  altEn,
  altSw,
  onChangeUrl,
  onChangeAltEn,
  onChangeAltSw,
  onUploadFile,
  gallery,
}: {
  coverUrl: string;
  altEn: string;
  altSw: string;
  onChangeUrl: (url: string) => void;
  onChangeAltEn: (alt: string) => void;
  onChangeAltSw: (alt: string) => void;
  onUploadFile: (file: File) => Promise<void>;
  gallery: MediaGalleryChoice[];
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showPicker, setShowPicker] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      await onUploadFile(file);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-dashed p-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`relative overflow-hidden rounded-xl border transition-colors ${
          dragging ? 'border-primary bg-primary/10' : 'bg-muted/30'
        }`}
      >
        {coverUrl ? (
          <img
            src={resolveMediaUrl(coverUrl)}
            alt={altEn || 'Cover preview'}
            className="max-h-60 w-full object-cover"
          />
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-36 w-full flex-col items-center justify-center p-4 text-center text-sm text-muted-foreground hover:bg-muted/50"
          >
            <Upload className="mb-2 h-6 w-6 text-primary" />
            <span className="font-semibold text-foreground">
              Drop a cover photo here or click to upload
            </span>
            <span className="mt-0.5 text-xs">JPEG, PNG, or WebP (max 5 MB)</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => void handleFile(e.target.files?.[0])}
        className="hidden"
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? (
            <>
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              Uploading…
            </>
          ) : (
            <>
              <ImagePlus className="mr-1.5 h-4 w-4" />
              {coverUrl ? 'Replace cover photo' : 'Upload cover photo'}
            </>
          )}
        </Button>

        {gallery.length > 0 && (
          <Button
            type="button"
            size="sm"
            variant={showPicker ? 'default' : 'outline'}
            onClick={() => setShowPicker((v) => !v)}
          >
            <Images className="mr-1.5 h-4 w-4" />
            Choose from library ({gallery.length})
          </Button>
        )}

        {coverUrl && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => onChangeUrl('')}
          >
            Remove cover
          </Button>
        )}
      </div>

      {showPicker && (
        <div className="grid max-h-52 grid-cols-3 gap-2 overflow-y-auto rounded-lg border bg-background p-2 sm:grid-cols-5">
          {gallery.map((item) => (
            <button
              key={item.url}
              type="button"
              onClick={() => {
                onChangeUrl(item.url);
                if (!altEn && item.alt) onChangeAltEn(item.alt);
                setShowPicker(false);
              }}
              className="overflow-hidden rounded-md border text-left transition-all hover:border-primary hover:ring-2 hover:ring-primary/30"
            >
              <img
                src={resolveMediaUrl(item.url)}
                alt={item.alt || item.label || ''}
                className="h-20 w-full object-cover"
                loading="lazy"
              />
              <p className="truncate px-1.5 py-1 text-[11px] text-muted-foreground">
                {item.label || item.alt || 'Select'}
              </p>
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <Input
          placeholder="Cover photo alt text (English)"
          value={altEn}
          onChange={(e) => onChangeAltEn(e.target.value)}
        />
        <Input
          placeholder="Maelezo ya picha ya jalada (Kiswahili)"
          value={altSw}
          onChange={(e) => onChangeAltSw(e.target.value)}
        />
      </div>
    </div>
  );
}

function LearningAuthoringStudio() {
  const text = useAppText();
  const queryClient = useQueryClient();
  const { accessToken: token, loading: authLoading } = useAppAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [studioTab, setStudioTab] = useState<'courses' | 'articles' | 'photos'>('courses');

  // Courses & lessons state
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [editorLang, setEditorLang] = useState<'en' | 'sw'>('en');
  const [previewMode, setPreviewMode] = useState(false);

  const [courseForm, setCourseForm] = useState({
    slug: '',
    topic: 'maternal' as CourseTopic,
    titleEn: '',
    titleSw: '',
    summaryEn: '',
    summarySw: '',
    coverImageUrl: '',
    coverAltEn: '',
    coverAltSw: '',
    estimatedMinutes: 5,
    published: false,
  });

  const [lessonForm, setLessonForm] = useState<{
    slug: string;
    titleEn: string;
    titleSw: string;
    summaryEn: string;
    summarySw: string;
    estimatedMinutes: number;
    contentEn: TipTapDoc;
    contentSw: TipTapDoc;
  }>({
    slug: '',
    titleEn: '',
    titleSw: '',
    summaryEn: '',
    summarySw: '',
    estimatedMinutes: 3,
    contentEn: EMPTY_TIPTAP_DOC,
    contentSw: EMPTY_TIPTAP_DOC,
  });

  // Articles state
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [articleLang, setArticleLang] = useState<'en' | 'sw'>('en');
  const [articlePreview, setArticlePreview] = useState(false);
  const [articleForm, setArticleForm] = useState<{
    slug: string;
    topic: CourseTopic;
    subcategory: string;
    readingTimeMinutes: number;
    titleEn: string;
    titleSw: string;
    summaryEn: string;
    summarySw: string;
    coverImageUrl: string;
    imageAltEn: string;
    imageAltSw: string;
    contentEn: TipTapDoc;
    contentSw: TipTapDoc;
  }>({
    slug: '',
    topic: 'maternal',
    subcategory: '',
    readingTimeMinutes: 3,
    titleEn: '',
    titleSw: '',
    summaryEn: '',
    summarySw: '',
    coverImageUrl: '',
    imageAltEn: '',
    imageAltSw: '',
    contentEn: EMPTY_TIPTAP_DOC,
    contentSw: EMPTY_TIPTAP_DOC,
  });

  // Photo Library upload form
  const libraryInputRef = useRef<HTMLInputElement | null>(null);
  const [libAltEn, setLibAltEn] = useState('');
  const [libAltSw, setLibAltSw] = useState('');
  const [libCaptionEn, setLibCaptionEn] = useState('');
  const [libUploading, setLibUploading] = useState(false);

  const rolesQuery = useQuery({
    queryKey: ['sauti-api-roles', token],
    enabled: Boolean(token),
    queryFn: () => fetchMyApiRoles(),
    retry: false,
  });

  const canAuthor = Boolean(
    rolesQuery.data?.roles.some((r) => r === 'admin' || r === 'clinician'),
  );
  const isAdmin = Boolean(rolesQuery.data?.roles.includes('admin'));

  const coursesQuery = useQuery({
    queryKey: ['admin-courses', token],
    enabled: Boolean(token && canAuthor),
    queryFn: () => fetchAdminCourses(token),
  });

  const articlesQuery = useQuery({
    queryKey: ['admin-articles', token],
    enabled: Boolean(token && canAuthor),
    queryFn: () => fetchAdminArticles(token),
  });

  const mediaLibraryQuery = useQuery({
    queryKey: ['admin-content-media', token],
    enabled: Boolean(token && canAuthor),
    queryFn: () => fetchContentMediaLibrary(token),
  });

  const careImagesQuery = useQuery({
    queryKey: ['care-image-library'],
    enabled: Boolean(token && canAuthor),
    queryFn: () => fetchCareImageLibrary(),
  });

  const galleryChoices = useMemo<MediaGalleryChoice[]>(() => {
    const uploaded = (mediaLibraryQuery.data ?? []).map((m) => ({
      url: m.url,
      alt: m.altEn || m.altSw,
      caption: m.captionEn || m.captionSw,
      label: m.captionEn || m.altEn || 'Uploaded photo',
    }));
    const curated = (careImagesQuery.data ?? []).map((img) => ({
      url: img.url,
      alt: img.altEn || img.titleEn,
      caption: '',
      label: img.titleEn || img.filename,
    }));
    return [...uploaded, ...curated];
  }, [mediaLibraryQuery.data, careImagesQuery.data]);

  const courses = coursesQuery.data ?? [];
  const selectedCourse = courses.find((c) => c.id === selectedCourseId) ?? null;

  const articles = articlesQuery.data ?? [];
  const selectedArticle = articles.find((a) => a.id === selectedArticleId) ?? null;

  function loadCourseIntoForm(course: CourseSummary) {
    setSelectedCourseId(course.id);
    setSelectedLessonId(null);
    setCourseForm({
      slug: course.slug,
      topic: course.topic,
      titleEn: course.titleEn,
      titleSw: course.titleSw,
      summaryEn: course.summaryEn,
      summarySw: course.summarySw,
      coverImageUrl: course.coverImageUrl,
      coverAltEn: course.coverAltEn,
      coverAltSw: course.coverAltSw,
      estimatedMinutes: course.estimatedMinutes,
      published: course.published,
    });
  }

  function startNewCourse() {
    setSelectedCourseId(null);
    setSelectedLessonId(null);
    setCourseForm({
      slug: '',
      topic: 'maternal',
      titleEn: '',
      titleSw: '',
      summaryEn: '',
      summarySw: '',
      coverImageUrl: '',
      coverAltEn: '',
      coverAltSw: '',
      estimatedMinutes: 5,
      published: false,
    });
  }

  function loadLessonIntoForm(lesson: LessonSummary) {
    setSelectedLessonId(lesson.id);
    setPreviewMode(false);
    setLessonForm({
      slug: lesson.slug,
      titleEn: lesson.titleEn,
      titleSw: lesson.titleSw,
      summaryEn: lesson.summaryEn,
      summarySw: lesson.summarySw,
      estimatedMinutes: lesson.estimatedMinutes,
      contentEn: lesson.contentEn ?? EMPTY_TIPTAP_DOC,
      contentSw: lesson.contentSw ?? EMPTY_TIPTAP_DOC,
    });
  }

  function startNewLesson() {
    setSelectedLessonId('new');
    setPreviewMode(false);
    setLessonForm({
      slug: '',
      titleEn: '',
      titleSw: '',
      summaryEn: '',
      summarySw: '',
      estimatedMinutes: 3,
      contentEn: EMPTY_TIPTAP_DOC,
      contentSw: EMPTY_TIPTAP_DOC,
    });
  }

  function loadArticleIntoForm(article: PublicArticle) {
    setSelectedArticleId(article.id);
    setArticlePreview(false);
    setArticleForm({
      slug: article.slug,
      topic: article.topic,
      subcategory: article.subcategory ?? '',
      readingTimeMinutes: article.readingTimeMinutes || 3,
      titleEn: article.titleEn,
      titleSw: article.titleSw,
      summaryEn: article.summaryEn,
      summarySw: article.summarySw,
      coverImageUrl: article.coverImageUrl ?? '',
      imageAltEn: article.imageAltEn ?? '',
      imageAltSw: article.imageAltSw ?? '',
      contentEn: parseRichOrMarkdownToTipTap(article.contentMarkdownEn, article.bodyEn),
      contentSw: parseRichOrMarkdownToTipTap(article.contentMarkdownSw, article.bodySw),
    });
  }

  function startNewArticle() {
    setSelectedArticleId(null);
    setArticlePreview(false);
    setArticleForm({
      slug: '',
      topic: 'maternal',
      subcategory: '',
      readingTimeMinutes: 3,
      titleEn: '',
      titleSw: '',
      summaryEn: '',
      summarySw: '',
      coverImageUrl: '',
      imageAltEn: '',
      imageAltSw: '',
      contentEn: EMPTY_TIPTAP_DOC,
      contentSw: EMPTY_TIPTAP_DOC,
    });
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await loginSautiApi(email.trim(), password);
      startSession(res);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    }
  }

  function handleLogout() {
    signOut();
  }

  const refreshAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
    void queryClient.invalidateQueries({ queryKey: ['public-courses'] });
    void queryClient.invalidateQueries({ queryKey: ['admin-articles'] });
    void queryClient.invalidateQueries({ queryKey: ['public-articles'] });
    void queryClient.invalidateQueries({ queryKey: ['admin-content-media'] });
  };

  // --- Course & Lesson Mutations ---

  const saveCourseMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        ...courseForm,
        slug: courseForm.slug || slugify(courseForm.titleEn),
      };
      if (selectedCourseId) {
        return updateAdminCourse(token, selectedCourseId, payload);
      }
      return createAdminCourse(token, payload);
    },
    onSuccess: (saved) => {
      setSelectedCourseId(saved.id);
      refreshAll();
      toast.success(text('Course saved.', 'Kozi imehifadhiwa.'));
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not save course.'),
  });

  const reviewCourseMutation = useMutation({
    mutationFn: async ({
      id,
      reviewStatus,
      published,
    }: {
      id: string;
      reviewStatus: 'pending' | 'reviewed' | 'archived';
      published: boolean;
    }) => reviewAdminCourse(token, id, { reviewStatus, published }),
    onSuccess: () => {
      refreshAll();
      toast.success(text('Review status updated.', 'Hali ya ukaguzi imesasishwa.'));
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Update failed.'),
  });

  const deleteCourseMutation = useMutation({
    mutationFn: (id: string) => deleteAdminCourse(token, id),
    onSuccess: () => {
      startNewCourse();
      refreshAll();
      toast.success(text('Course deleted.', 'Kozi imefutwa.'));
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Delete failed.'),
  });

  const saveLessonMutation = useMutation({
    mutationFn: async () => {
      if (!selectedCourseId) throw new Error('Select or save a course first.');
      const payload = {
        ...lessonForm,
        slug: lessonForm.slug || slugify(lessonForm.titleEn),
      };
      if (selectedLessonId && selectedLessonId !== 'new') {
        return updateAdminLesson(token, selectedLessonId, payload);
      }
      return createAdminLesson(token, selectedCourseId, payload);
    },
    onSuccess: (saved) => {
      setSelectedLessonId(saved.id);
      refreshAll();
      toast.success(text('Lesson saved.', 'Somo limehifadhiwa.'));
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not save lesson.'),
  });

  const deleteLessonMutation = useMutation({
    mutationFn: (id: string) => deleteAdminLesson(token, id),
    onSuccess: () => {
      setSelectedLessonId(null);
      refreshAll();
      toast.success(text('Lesson deleted.', 'Somo limefutwa.'));
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Delete failed.'),
  });

  // --- Article Mutations ---

  const saveArticleMutation = useMutation({
    mutationFn: async () => {
      const slug = articleForm.slug || slugify(articleForm.titleEn);
      const bodyEn = extractParagraphsFromTipTap(articleForm.contentEn, articleForm.summaryEn);
      const bodySw = extractParagraphsFromTipTap(articleForm.contentSw, articleForm.summarySw);
      const payload = {
        slug,
        topic: articleForm.topic,
        subcategory: articleForm.subcategory.trim(),
        readingTimeMinutes: articleForm.readingTimeMinutes,
        titleEn: articleForm.titleEn.trim(),
        titleSw: articleForm.titleSw.trim(),
        summaryEn: articleForm.summaryEn.trim(),
        summarySw: articleForm.summarySw.trim(),
        coverImageUrl: articleForm.coverImageUrl,
        imageAltEn: articleForm.imageAltEn.trim(),
        imageAltSw: articleForm.imageAltSw.trim(),
        bodyEn,
        bodySw,
        contentMarkdownEn: JSON.stringify(articleForm.contentEn),
        contentMarkdownSw: JSON.stringify(articleForm.contentSw),
        status: 'published',
      };
      if (selectedArticleId) {
        return updateAdminArticle(selectedArticleId, payload, token);
      }
      return createAdminArticle(payload, token);
    },
    onSuccess: (saved) => {
      setSelectedArticleId(saved.id);
      refreshAll();
      toast.success(text('Article & photos saved.', 'Makala na picha zimehifadhiwa.'));
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not save article.'),
  });

  const reviewArticleMutation = useMutation({
    mutationFn: async ({
      id,
      reviewStatus,
    }: {
      id: string;
      reviewStatus: 'pending' | 'reviewed' | 'archived';
    }) => reviewAdminArticle(id, reviewStatus, token),
    onSuccess: () => {
      refreshAll();
      toast.success(text('Article review status updated.', 'Ukaguzi wa makala umesasishwa.'));
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Review update failed.'),
  });

  const deleteArticleMutation = useMutation({
    mutationFn: (id: string) => deleteAdminArticle(id, token),
    onSuccess: () => {
      startNewArticle();
      refreshAll();
      toast.success(text('Article deleted.', 'Makala imefutwa.'));
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Delete failed.'),
  });

  async function moveLesson(index: number, delta: -1 | 1) {
    if (!selectedCourse?.lessons) return;
    const list = [...selectedCourse.lessons];
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target]!, list[index]!];
    try {
      await reorderAdminLessons(
        token,
        selectedCourse.id,
        list.map((l) => l.id),
      );
      refreshAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not reorder lessons.');
    }
  }

  async function handleLibraryUpload(file: File | undefined) {
    if (!file) return;
    setLibUploading(true);
    try {
      await uploadContentMedia(token, file, {
        altEn: libAltEn.trim(),
        altSw: libAltSw.trim(),
        captionEn: libCaptionEn.trim(),
      });
      setLibAltEn('');
      setLibAltSw('');
      setLibCaptionEn('');
      refreshAll();
      toast.success(text('Photo added to library.', 'Picha imeongezwa kwenye maktaba.'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setLibUploading(false);
      if (libraryInputRef.current) libraryInputRef.current.value = '';
    }
  }

  if (authLoading) {
    return <p className="py-8 text-muted-foreground">{text('Loading…', 'Inapakia…')}</p>;
  }

  if (!token) {
    return (
      <div className="max-w-md">
        <PageTitle
          title={text('Learning & Photo Studio', 'Studio ya Elimu na Picha')}
          sub={text(
            'Sign in with an admin or clinician Sauti Salama API account to author courses, articles, and upload photos.',
            'Ingia na akaunti ya msimamizi au mtabibu wa Sauti Salama API kuandaa kozi, makala, na kupakia picha.',
          )}
        />
        <form onSubmit={handleLogin} className="space-y-4 rounded-xl border bg-card p-6">
          <Input
            type="email"
            required
            placeholder="admin@sautisalama.health"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {authError && <p className="text-sm text-destructive">{authError}</p>}
          <Button type="submit" className="w-full">
            {text('Sign in to Studio', 'Ingia kwenye Studio')}
          </Button>
        </form>
      </div>
    );
  }

  if (rolesQuery.isLoading) {
    return (
      <p className="py-8 text-muted-foreground">
        {text('Checking permissions…', 'Inakagua ruhusa…')}
      </p>
    );
  }

  if (!canAuthor) {
    return (
      <div className="space-y-4">
        <PageTitle title={text('Learning & Photo Studio', 'Studio ya Elimu na Picha')} />
        <p className="text-muted-foreground">
          {text(
            'Only clinician and admin accounts can access the authoring studio.',
            'Akaunti za wataalamu na wasimamizi pekee ndizo zinaweza kutumia studio hii.',
          )}
        </p>
        <Button variant="outline" onClick={handleLogout}>
          <LogOut className="mr-2 h-4 w-4" />
          {text('Sign out', 'Toka')}
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageTitle
          title={text('Learning & Photo Studio', 'Studio ya Elimu na Picha')}
          sub={text(
            'Author bilingual courses, lessons, and illustrated articles with cover photos, drag-and-drop inline photos, and clinical callouts.',
            'Andaa kozi, masomo, na makala za lugha mbili zenye picha za jalada, picha za ndani, na vidokezo vya kitabibu.',
          )}
        />
        <div className="flex flex-wrap gap-2">
          {studioTab === 'courses' && (
            <Button variant="outline" onClick={startNewCourse}>
              <Plus className="mr-1 h-4 w-4" />
              {text('New course', 'Kozi mpya')}
            </Button>
          )}
          {studioTab === 'articles' && (
            <Button variant="outline" onClick={startNewArticle}>
              <Plus className="mr-1 h-4 w-4" />
              {text('New article', 'Makala mpya')}
            </Button>
          )}
          <Button variant="ghost" onClick={handleLogout}>
            <LogOut className="mr-1 h-4 w-4" />
            {text('Sign out', 'Toka')}
          </Button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="mb-6 flex flex-wrap gap-2 border-b pb-3">
        <Button
          type="button"
          variant={studioTab === 'courses' ? 'default' : 'outline'}
          onClick={() => setStudioTab('courses')}
        >
          <BookOpen className="mr-2 h-4 w-4" />
          {text('Courses & Lessons', 'Kozi na Masomo')} ({courses.length})
        </Button>
        <Button
          type="button"
          variant={studioTab === 'articles' ? 'default' : 'outline'}
          onClick={() => setStudioTab('articles')}
        >
          <FileText className="mr-2 h-4 w-4" />
          {text('Illustrated Articles', 'Makala zenye Picha')} ({articles.length})
        </Button>
        <Button
          type="button"
          variant={studioTab === 'photos' ? 'default' : 'outline'}
          onClick={() => setStudioTab('photos')}
        >
          <Images className="mr-2 h-4 w-4" />
          {text('Photo Library', 'Maktaba ya Picha')} ({galleryChoices.length})
        </Button>
      </div>

      {/* ================= COURSES & LESSONS TAB ================= */}
      {studioTab === 'courses' && (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <aside className="space-y-4">
            <div className="rounded-xl border bg-card p-4">
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {text('Courses', 'Kozi')} ({courses.length})
              </h2>
              <div className="max-h-80 space-y-2 overflow-y-auto">
                {courses.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => loadCourseIntoForm(c)}
                    className={`w-full rounded-lg border p-3 text-left text-sm transition-colors ${
                      selectedCourseId === c.id
                        ? 'border-primary bg-primary/10 font-semibold'
                        : 'hover:bg-muted/40'
                    }`}
                  >
                    <p className="line-clamp-1">{c.titleEn}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {c.topic} · {c.reviewStatus} · {c.published ? 'Published' : 'Draft'}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {selectedCourse && (
              <div className="rounded-xl border bg-card p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {text('Lessons', 'Masomo')} ({selectedCourse.lessons?.length ?? 0})
                  </h2>
                  <Button size="sm" variant="outline" onClick={startNewLesson}>
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="space-y-2">
                  {(selectedCourse.lessons ?? []).map((l, idx) => (
                    <div
                      key={l.id}
                      className={`flex items-center justify-between gap-1 rounded-lg border p-2 text-xs ${
                        selectedLessonId === l.id ? 'border-primary bg-primary/10' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => loadLessonIntoForm(l)}
                        className="flex-1 truncate text-left font-medium"
                      >
                        {idx + 1}. {l.titleEn}
                      </button>
                      <div className="flex shrink-0">
                        <button
                          type="button"
                          onClick={() => void moveLesson(idx, -1)}
                          className="p-1 text-muted-foreground hover:text-foreground"
                          aria-label="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void moveLesson(idx, 1)}
                          className="p-1 text-muted-foreground hover:text-foreground"
                          aria-label="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>

          <section className="space-y-6">
            {selectedLessonId ? (
              <div className="space-y-4 rounded-xl border bg-card p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-bold">
                    {selectedLessonId === 'new'
                      ? text('New Lesson', 'Somo Jipya')
                      : text('Edit Lesson', 'Hariri Somo')}
                  </h2>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={previewMode ? 'default' : 'outline'}
                      onClick={() => setPreviewMode(!previewMode)}
                    >
                      <Eye className="mr-1 h-4 w-4" />
                      {previewMode ? 'Editor' : 'Preview'}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelectedLessonId(null)}
                    >
                      Back to course cover
                    </Button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    placeholder="Lesson title (English)"
                    value={lessonForm.titleEn}
                    onChange={(e) =>
                      setLessonForm({
                        ...lessonForm,
                        titleEn: e.target.value,
                        slug: lessonForm.slug || slugify(e.target.value),
                      })
                    }
                  />
                  <Input
                    placeholder="Kichwa cha somo (Kiswahili)"
                    value={lessonForm.titleSw}
                    onChange={(e) => setLessonForm({ ...lessonForm, titleSw: e.target.value })}
                  />
                  <Input
                    placeholder="slug-in-kebab-case"
                    value={lessonForm.slug}
                    onChange={(e) =>
                      setLessonForm({ ...lessonForm, slug: slugify(e.target.value) })
                    }
                  />
                  <Input
                    type="number"
                    min={1}
                    max={120}
                    placeholder="Minutes"
                    value={lessonForm.estimatedMinutes}
                    onChange={(e) =>
                      setLessonForm({
                        ...lessonForm,
                        estimatedMinutes: Number(e.target.value) || 3,
                      })
                    }
                  />
                </div>

                <div className="flex gap-2 border-b pb-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={editorLang === 'en' ? 'default' : 'outline'}
                    onClick={() => setEditorLang('en')}
                  >
                    English Body
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={editorLang === 'sw' ? 'default' : 'outline'}
                    onClick={() => setEditorLang('sw')}
                  >
                    Kiswahili Body
                  </Button>
                </div>

                {previewMode ? (
                  <div className="rounded-xl border bg-background p-6">
                    <RichContentRenderer
                      doc={editorLang === 'en' ? lessonForm.contentEn : lessonForm.contentSw}
                    />
                  </div>
                ) : (
                  <SautiRichEditor
                    key={`${selectedLessonId}-${editorLang}`}
                    value={editorLang === 'en' ? lessonForm.contentEn : lessonForm.contentSw}
                    mediaGallery={galleryChoices}
                    onChange={(doc) =>
                      setLessonForm((prev) =>
                        editorLang === 'en'
                          ? { ...prev, contentEn: doc }
                          : { ...prev, contentSw: doc },
                      )
                    }
                    onUploadImage={async (file, meta) => {
                      const uploaded = await uploadContentMedia(token, file, {
                        altEn: editorLang === 'en' ? meta.alt : '',
                        altSw: editorLang === 'sw' ? meta.alt : '',
                        captionEn: editorLang === 'en' ? meta.caption : '',
                        captionSw: editorLang === 'sw' ? meta.caption : '',
                      });
                      void queryClient.invalidateQueries({ queryKey: ['admin-content-media'] });
                      return uploaded.url;
                    }}
                  />
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <Button
                    type="button"
                    disabled={saveLessonMutation.isPending}
                    onClick={() => saveLessonMutation.mutate()}
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {text('Save lesson', 'Hifadhi somo')}
                  </Button>
                  {isAdmin && selectedLessonId !== 'new' && (
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => deleteLessonMutation.mutate(selectedLessonId)}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      {text('Delete lesson', 'Futa somo')}
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4 rounded-xl border bg-card p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-bold">
                    {selectedCourseId
                      ? text('Course Cover Page', 'Jalada la Kozi')
                      : text('Create New Course', 'Unda Kozi Mpya')}
                  </h2>
                  {selectedCourse && (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          reviewCourseMutation.mutate({
                            id: selectedCourse.id,
                            reviewStatus: 'reviewed',
                            published: true,
                          })
                        }
                      >
                        <CheckCircle2 className="mr-1 h-4 w-4 text-teal" />
                        Approve & Publish
                      </Button>
                      <Button type="button" size="sm" onClick={startNewLesson}>
                        <Plus className="mr-1 h-4 w-4" />
                        Add lesson
                      </Button>
                    </div>
                  )}
                </div>

                <CoverPhotoField
                  coverUrl={courseForm.coverImageUrl}
                  altEn={courseForm.coverAltEn}
                  altSw={courseForm.coverAltSw}
                  onChangeUrl={(url) =>
                    setCourseForm((prev) => ({ ...prev, coverImageUrl: url }))
                  }
                  onChangeAltEn={(alt) =>
                    setCourseForm((prev) => ({ ...prev, coverAltEn: alt }))
                  }
                  onChangeAltSw={(alt) =>
                    setCourseForm((prev) => ({ ...prev, coverAltSw: alt }))
                  }
                  gallery={galleryChoices}
                  onUploadFile={async (file) => {
                    const uploaded = await uploadContentMedia(token, file, {
                      altEn: courseForm.coverAltEn || courseForm.titleEn,
                      altSw: courseForm.coverAltSw || courseForm.titleSw,
                    });
                    setCourseForm((prev) => ({ ...prev, coverImageUrl: uploaded.url }));
                    void queryClient.invalidateQueries({ queryKey: ['admin-content-media'] });
                    toast.success(text('Cover photo uploaded.', 'Picha ya jalada imepakiwa.'));
                  }}
                />

                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    placeholder="Course title (English)"
                    value={courseForm.titleEn}
                    onChange={(e) =>
                      setCourseForm({
                        ...courseForm,
                        titleEn: e.target.value,
                        slug: courseForm.slug || slugify(e.target.value),
                      })
                    }
                  />
                  <Input
                    placeholder="Kichwa cha kozi (Kiswahili)"
                    value={courseForm.titleSw}
                    onChange={(e) => setCourseForm({ ...courseForm, titleSw: e.target.value })}
                  />
                  <Input
                    placeholder="course-slug"
                    value={courseForm.slug}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, slug: slugify(e.target.value) })
                    }
                  />
                  <select
                    value={courseForm.topic}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, topic: e.target.value as CourseTopic })
                    }
                    className="h-10 rounded-md border bg-background px-3 text-sm"
                  >
                    {topics.map((tp) => (
                      <option key={tp} value={tp}>
                        {tp}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Textarea
                    placeholder="Short summary (English)"
                    value={courseForm.summaryEn}
                    onChange={(e) => setCourseForm({ ...courseForm, summaryEn: e.target.value })}
                  />
                  <Textarea
                    placeholder="Muhtasari mfupi (Kiswahili)"
                    value={courseForm.summarySw}
                    onChange={(e) => setCourseForm({ ...courseForm, summarySw: e.target.value })}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={courseForm.published}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, published: e.target.checked })
                      }
                    />
                    {text('Published (visible to learners)', 'Imechapishwa (inaonekana kwa wasomaji)')}
                  </label>

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      disabled={saveCourseMutation.isPending}
                      onClick={() => saveCourseMutation.mutate()}
                    >
                      <Save className="mr-2 h-4 w-4" />
                      {text('Save course', 'Hifadhi kozi')}
                    </Button>
                    {isAdmin && selectedCourseId && (
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() => deleteCourseMutation.mutate(selectedCourseId)}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        {text('Delete', 'Futa')}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================= ILLUSTRATED ARTICLES TAB ================= */}
      {studioTab === 'articles' && (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <aside className="rounded-xl border bg-card p-4">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {text('Articles', 'Makala')} ({articles.length})
            </h2>
            <div className="max-h-[560px] space-y-2 overflow-y-auto">
              {articles.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => loadArticleIntoForm(art)}
                  className={`flex w-full items-start gap-2.5 rounded-lg border p-2.5 text-left text-sm transition-colors ${
                    selectedArticleId === art.id
                      ? 'border-primary bg-primary/10 font-semibold'
                      : 'hover:bg-muted/40'
                  }`}
                >
                  {art.coverImageUrl ? (
                    <img
                      src={resolveMediaUrl(art.coverImageUrl)}
                      alt=""
                      className="h-11 w-11 shrink-0 rounded-md object-cover"
                    />
                  ) : (
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-muted">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1">{art.titleEn}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {art.topic} · {art.reviewStatus}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </aside>

          <section className="space-y-4 rounded-xl border bg-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">
                {selectedArticleId
                  ? text('Edit Illustrated Article', 'Hariri Makala yenye Picha')
                  : text('New Illustrated Article', 'Makala Mpya yenye Picha')}
              </h2>
              <div className="flex flex-wrap gap-2">
                {selectedArticle && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      reviewArticleMutation.mutate({
                        id: selectedArticle.id,
                        reviewStatus: 'reviewed',
                      })
                    }
                  >
                    <CheckCircle2 className="mr-1 h-4 w-4 text-teal" />
                    Approve & Mark Reviewed
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant={articlePreview ? 'default' : 'outline'}
                  onClick={() => setArticlePreview((v) => !v)}
                >
                  <Eye className="mr-1 h-4 w-4" />
                  {articlePreview ? 'Editor' : 'Preview'}
                </Button>
              </div>
            </div>

            <CoverPhotoField
              coverUrl={articleForm.coverImageUrl}
              altEn={articleForm.imageAltEn}
              altSw={articleForm.imageAltSw}
              onChangeUrl={(url) =>
                setArticleForm((prev) => ({ ...prev, coverImageUrl: url }))
              }
              onChangeAltEn={(alt) =>
                setArticleForm((prev) => ({ ...prev, imageAltEn: alt }))
              }
              onChangeAltSw={(alt) =>
                setArticleForm((prev) => ({ ...prev, imageAltSw: alt }))
              }
              gallery={galleryChoices}
              onUploadFile={async (file) => {
                const uploaded = await uploadArticleCover(file, token);
                setArticleForm((prev) => ({ ...prev, coverImageUrl: uploaded.url }));
                toast.success(text('Article cover uploaded.', 'Picha ya makala imepakiwa.'));
              }}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                placeholder="Article title (English)"
                value={articleForm.titleEn}
                onChange={(e) =>
                  setArticleForm({
                    ...articleForm,
                    titleEn: e.target.value,
                    slug: articleForm.slug || slugify(e.target.value),
                  })
                }
              />
              <Input
                placeholder="Kichwa cha makala (Kiswahili)"
                value={articleForm.titleSw}
                onChange={(e) => setArticleForm({ ...articleForm, titleSw: e.target.value })}
              />
              <Input
                placeholder="article-slug"
                value={articleForm.slug}
                onChange={(e) =>
                  setArticleForm({ ...articleForm, slug: slugify(e.target.value) })
                }
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={articleForm.topic}
                  onChange={(e) =>
                    setArticleForm({ ...articleForm, topic: e.target.value as CourseTopic })
                  }
                  className="h-10 rounded-md border bg-background px-3 text-sm"
                >
                  {topics.map((tp) => (
                    <option key={tp} value={tp}>
                      {tp}
                    </option>
                  ))}
                </select>
                <Input
                  type="number"
                  min={1}
                  max={60}
                  placeholder="Read mins"
                  value={articleForm.readingTimeMinutes}
                  onChange={(e) =>
                    setArticleForm({
                      ...articleForm,
                      readingTimeMinutes: Number(e.target.value) || 2,
                    })
                  }
                />
              </div>
              <Input
                placeholder="Subcategory (e.g. Pregnancy nutrition)"
                value={articleForm.subcategory}
                onChange={(e) =>
                  setArticleForm({ ...articleForm, subcategory: e.target.value })
                }
                className="sm:col-span-2"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Textarea
                placeholder="Short summary (English)"
                value={articleForm.summaryEn}
                onChange={(e) => setArticleForm({ ...articleForm, summaryEn: e.target.value })}
              />
              <Textarea
                placeholder="Muhtasari mfupi (Kiswahili)"
                value={articleForm.summarySw}
                onChange={(e) => setArticleForm({ ...articleForm, summarySw: e.target.value })}
              />
            </div>

            <div className="flex gap-2 border-b pb-2">
              <Button
                type="button"
                size="sm"
                variant={articleLang === 'en' ? 'default' : 'outline'}
                onClick={() => setArticleLang('en')}
              >
                English Body & Inline Photos
              </Button>
              <Button
                type="button"
                size="sm"
                variant={articleLang === 'sw' ? 'default' : 'outline'}
                onClick={() => setArticleLang('sw')}
              >
                Kiswahili Body & Inline Photos
              </Button>
            </div>

            {articlePreview ? (
              <div className="rounded-xl border bg-background p-6">
                <RichContentRenderer
                  doc={articleLang === 'en' ? articleForm.contentEn : articleForm.contentSw}
                />
              </div>
            ) : (
              <SautiRichEditor
                key={`article-${selectedArticleId ?? 'new'}-${articleLang}`}
                value={articleLang === 'en' ? articleForm.contentEn : articleForm.contentSw}
                mediaGallery={galleryChoices}
                placeholder="Write article content, click Photo to upload with caption, or drag & drop images directly…"
                onChange={(doc) =>
                  setArticleForm((prev) =>
                    articleLang === 'en'
                      ? { ...prev, contentEn: doc }
                      : { ...prev, contentSw: doc },
                  )
                }
                onUploadImage={async (file, meta) => {
                  const uploaded = await uploadContentMedia(token, file, {
                    altEn: articleLang === 'en' ? meta.alt : '',
                    altSw: articleLang === 'sw' ? meta.alt : '',
                    captionEn: articleLang === 'en' ? meta.caption : '',
                    captionSw: articleLang === 'sw' ? meta.caption : '',
                  });
                  void queryClient.invalidateQueries({ queryKey: ['admin-content-media'] });
                  return uploaded.url;
                }}
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <Button
                type="button"
                disabled={saveArticleMutation.isPending}
                onClick={() => saveArticleMutation.mutate()}
              >
                <Save className="mr-2 h-4 w-4" />
                {text('Save article', 'Hifadhi makala')}
              </Button>
              {isAdmin && selectedArticleId && (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => deleteArticleMutation.mutate(selectedArticleId)}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  {text('Delete article', 'Futa makala')}
                </Button>
              )}
            </div>
          </section>
        </div>
      )}

      {/* ================= PHOTO LIBRARY TAB ================= */}
      {studioTab === 'photos' && (
        <div className="space-y-6">
          <div className="rounded-xl border bg-card p-6">
            <h2 className="mb-3 text-lg font-bold">
              {text('Upload new learning photo', 'Pakia picha mpya ya elimu')}
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                placeholder="Alt text (English)"
                value={libAltEn}
                onChange={(e) => setLibAltEn(e.target.value)}
              />
              <Input
                placeholder="Maelezo ya picha (Kiswahili)"
                value={libAltSw}
                onChange={(e) => setLibAltSw(e.target.value)}
              />
              <Input
                placeholder="Default caption (optional)"
                value={libCaptionEn}
                onChange={(e) => setLibCaptionEn(e.target.value)}
              />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <input
                ref={libraryInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={libUploading}
                onChange={(e) => void handleLibraryUpload(e.target.files?.[0])}
                className="hidden"
              />
              <Button
                type="button"
                disabled={libUploading}
                onClick={() => libraryInputRef.current?.click()}
              >
                {libUploading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Uploading…
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Select photo to upload (JPEG, PNG, WebP)
                  </>
                )}
              </Button>
            </div>
          </div>

          <section>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">
              {text('Uploaded studio photos', 'Picha zilizopakiwa')} (
              {(mediaLibraryQuery.data ?? []).length})
            </h3>
            {(mediaLibraryQuery.data ?? []).length === 0 ? (
              <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
                {text(
                  'No custom studio photos uploaded yet. Upload one above to reuse across courses and articles.',
                  'Bado hakuna picha zilizopakiwa kwenye studio. Pakia picha hapo juu ili kuitumia kwenye kozi na makala.',
                )}
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {(mediaLibraryQuery.data ?? []).map((item) => (
                  <div key={item.id} className="overflow-hidden rounded-xl border bg-card">
                    <img
                      src={resolveMediaUrl(item.url)}
                      alt={item.altEn || item.captionEn}
                      className="h-40 w-full object-cover"
                      loading="lazy"
                    />
                    <div className="p-3 text-xs">
                      <p className="truncate font-semibold">
                        {item.captionEn || item.altEn || 'Uploaded photo'}
                      </p>
                      <p className="mt-0.5 text-muted-foreground">
                        {Math.round(item.sizeBytes / 1024)} KB · {item.mimeType}
                      </p>
                      {isAdmin && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="mt-2 h-7 px-2 text-destructive"
                          onClick={async () => {
                            try {
                              await deleteContentMedia(item.id, token);
                              refreshAll();
                              toast.success('Photo deleted.');
                            } catch (err) {
                              toast.error(
                                err instanceof Error ? err.message : 'Could not delete photo.',
                              );
                            }
                          }}
                        >
                          <Trash2 className="mr-1 h-3.5 w-3.5" />
                          Delete
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">
              {text('Curated health photo gallery', 'Maktaba ya picha za afya')} (
              {(careImagesQuery.data ?? []).length})
            </h3>
            <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {(careImagesQuery.data ?? []).map((img) => (
                <div key={img.filename} className="overflow-hidden rounded-xl border bg-card">
                  <img
                    src={resolveMediaUrl(img.url)}
                    alt={img.altEn || img.titleEn}
                    className="h-36 w-full object-cover"
                    loading="lazy"
                  />
                  <div className="p-3 text-xs">
                    <p className="truncate font-semibold">{img.titleEn || img.filename}</p>
                    <p className="mt-0.5 truncate text-muted-foreground">{img.provider}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
