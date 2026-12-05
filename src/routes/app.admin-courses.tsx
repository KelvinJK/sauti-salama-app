import { useState, type FormEvent } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  ImagePlus,
  LogOut,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageTitle } from '@/components/app/AppShell';
import { RichContentRenderer } from '@/components/editor/RichContentRenderer';
import { SautiRichEditor } from '@/components/editor/SautiRichEditor';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useAppText } from '@/lib/app-copy';
import { appSeo as seo } from '@/lib/seo';
import {
  EMPTY_TIPTAP_DOC,
  createAdminCourse,
  createAdminLesson,
  deleteAdminCourse,
  deleteAdminLesson,
  fetchAdminCourses,
  fetchMyApiRoles,
  getStoredAdminToken,
  loginSautiApi,
  reorderAdminLessons,
  resolveMediaUrl,
  reviewAdminCourse,
  setStoredAdminToken,
  updateAdminCourse,
  updateAdminLesson,
  uploadContentMedia,
  type CourseSummary,
  type CourseTopic,
  type LessonSummary,
  type TipTapDoc,
} from '@/lib/sauti-api';

export const Route = createFileRoute('/app/admin-courses')({
  staticData: { sitemap: false },
  head: () =>
    seo('Courses Authoring Studio', 'Admin & clinician WYSIWYG course and lesson editor.'),
  component: AdminCoursesStudio,
});

const topics: CourseTopic[] = ['reproductive', 'menstrual', 'maternal', 'child', 'nutrition'];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function AdminCoursesStudio() {
  const text = useAppText();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string>(() => getStoredAdminToken());
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [editorLang, setEditorLang] = useState<'en' | 'sw'>('en');
  const [previewMode, setPreviewMode] = useState(false);

  // Course form state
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

  // Lesson form state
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

  const rolesQuery = useQuery({
    queryKey: ['sauti-api-roles', token],
    enabled: Boolean(token),
    queryFn: () => fetchMyApiRoles(token),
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

  const courses = coursesQuery.data ?? [];
  const selectedCourse = courses.find((c) => c.id === selectedCourseId) ?? null;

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

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await loginSautiApi(email.trim(), password);
      setStoredAdminToken(res.accessToken);
      setToken(res.accessToken);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    }
  }

  function handleLogout() {
    setStoredAdminToken('');
    setToken('');
  }

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
    void queryClient.invalidateQueries({ queryKey: ['public-courses'] });
  };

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
      refresh();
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
      refresh();
      toast.success(text('Review status updated.', 'Hali ya ukaguzi imesasishwa.'));
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Update failed.'),
  });

  const deleteCourseMutation = useMutation({
    mutationFn: (id: string) => deleteAdminCourse(token, id),
    onSuccess: () => {
      startNewCourse();
      refresh();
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
      refresh();
      toast.success(text('Lesson saved.', 'Somo limehifadhiwa.'));
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not save lesson.'),
  });

  const deleteLessonMutation = useMutation({
    mutationFn: (id: string) => deleteAdminLesson(token, id),
    onSuccess: () => {
      setSelectedLessonId(null);
      refresh();
      toast.success(text('Lesson deleted.', 'Somo limefutwa.'));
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
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not reorder lessons.');
    }
  }

  async function handleCoverUpload(file: File | undefined) {
    if (!file) return;
    try {
      const uploaded = await uploadContentMedia(token, file, {
        altEn: courseForm.coverAltEn || courseForm.titleEn,
        altSw: courseForm.coverAltSw || courseForm.titleSw,
      });
      setCourseForm((prev) => ({ ...prev, coverImageUrl: uploaded.url }));
      toast.success(text('Cover image uploaded.', 'Picha ya jalada imepakiwa.'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Cover upload failed.');
    }
  }

  if (!token) {
    return (
      <div className="max-w-md">
        <PageTitle
          title={text('Courses Authoring Studio', 'Studio ya Kuandaa Kozi')}
          sub={text(
            'Sign in with an admin or clinician Sauti Salama API account to author bilingual courses and lessons.',
            'Ingia na akaunti ya msimamizi au mtabibu wa Sauti Salama API kuandaa kozi na masomo.',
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
    return <p className="py-8 text-muted-foreground">{text('Checking permissions…', 'Inakagua ruhusa…')}</p>;
  }

  if (!canAuthor) {
    return (
      <div className="space-y-4">
        <PageTitle title={text('Courses Authoring Studio', 'Studio ya Kuandaa Kozi')} />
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
          title={text('Courses Authoring Studio', 'Studio ya Kuandaa Kozi')}
          sub={text(
            'Create bilingual courses with cover pages, inline captioned photos, YouTube/Vimeo embeds, and clinical callouts.',
            'Unda kozi za lugha mbili zenye picha za jalada, picha zenye maelezo, video, na vidokezo vya kitabibu.',
          )}
        />
        <div className="flex gap-2">
          <Button variant="outline" onClick={startNewCourse}>
            <Plus className="mr-1 h-4 w-4" />
            {text('New course', 'Kozi mpya')}
          </Button>
          <Button variant="ghost" onClick={handleLogout}>
            <LogOut className="mr-1 h-4 w-4" />
            {text('Sign out', 'Toka')}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Left Sidebar: Courses & Lessons */}
        <aside className="space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {text('Courses', 'Kozi')} ({courses.length})
            </h2>
            <div className="space-y-2">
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

        {/* Right Workspace: Course Cover Editor OR Lesson WYSIWYG Editor */}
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
                  onChange={(e) => setLessonForm({ ...lessonForm, slug: slugify(e.target.value) })}
                />
                <Input
                  type="number"
                  min={1}
                  max={120}
                  placeholder="Minutes"
                  value={lessonForm.estimatedMinutes}
                  onChange={(e) =>
                    setLessonForm({ ...lessonForm, estimatedMinutes: Number(e.target.value) || 3 })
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
                  onChange={(doc) =>
                    setLessonForm((prev) =>
                      editorLang === 'en' ? { ...prev, contentEn: doc } : { ...prev, contentSw: doc },
                    )
                  }
                  onUploadImage={async (file, meta) => {
                    const uploaded = await uploadContentMedia(token, file, {
                      altEn: editorLang === 'en' ? meta.alt : '',
                      altSw: editorLang === 'sw' ? meta.alt : '',
                      captionEn: editorLang === 'en' ? meta.caption : '',
                      captionSw: editorLang === 'sw' ? meta.caption : '',
                    });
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

              {/* Cover photo upload + preview */}
              <div className="rounded-xl border border-dashed p-4">
                {courseForm.coverImageUrl ? (
                  <img
                    src={resolveMediaUrl(courseForm.coverImageUrl)}
                    alt={courseForm.coverAltEn || courseForm.titleEn}
                    className="mb-3 max-h-56 w-full rounded-xl object-cover"
                  />
                ) : (
                  <div className="mb-3 flex h-32 items-center justify-center rounded-xl bg-muted/40 text-sm text-muted-foreground">
                    <ImagePlus className="mr-2 h-5 w-5" />
                    No cover photo yet
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => void handleCoverUpload(e.target.files?.[0])}
                    className="text-sm"
                  />
                  {courseForm.coverImageUrl && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setCourseForm({ ...courseForm, coverImageUrl: '' })}
                    >
                      Remove cover
                    </Button>
                  )}
                </div>
              </div>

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
                  onChange={(e) => setCourseForm({ ...courseForm, slug: slugify(e.target.value) })}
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
                    onChange={(e) => setCourseForm({ ...courseForm, published: e.target.checked })}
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
    </div>
  );
}
