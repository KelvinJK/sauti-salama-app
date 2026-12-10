import { useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import LinkExtension from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import {
  AlertTriangle,
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Images,
  Info,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Quote,
  Redo2,
  Undo2,
  Upload,
  Video,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EMPTY_TIPTAP_DOC, resolveMediaUrl, type TipTapDoc } from '@/lib/sauti-api';
import { CalloutNode, FigureNode, VideoEmbedNode, parseVideoUrl } from './extensions';

export type MediaGalleryChoice = {
  url: string;
  alt?: string;
  caption?: string;
  label?: string;
};

type Props = {
  value: TipTapDoc;
  onChange: (doc: TipTapDoc) => void;
  onUploadImage: (file: File, meta: { alt: string; caption: string }) => Promise<string>;
  mediaGallery?: MediaGalleryChoice[];
  placeholder?: string;
};

const ACCEPTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function SautiRichEditor({
  value,
  onChange,
  onUploadImage,
  mediaGallery = [],
  placeholder,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadHandlerRef = useRef(onUploadImage);
  uploadHandlerRef.current = onUploadImage;

  const [panel, setPanel] = useState<'none' | 'link' | 'image' | 'library' | 'video'>('none');
  const [linkUrl, setLinkUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoCaption, setVideoCaption] = useState('');
  const [imgAlt, setImgAlt] = useState('');
  const [imgCaption, setImgCaption] = useState('');
  const [stagedFile, setStagedFile] = useState<File | null>(null);
  const [stagedPreview, setStagedPreview] = useState('');
  const [draggingOver, setDraggingOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [panelError, setPanelError] = useState('');

  useEffect(() => {
    if (!stagedFile) {
      setStagedPreview('');
      return;
    }
    const objectUrl = URL.createObjectURL(stagedFile);
    setStagedPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [stagedFile]);

  async function quickUploadIntoEditor(file: File, editorInstance: ReturnType<typeof useEditor>) {
    if (!editorInstance) return;
    if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
      setPanel('image');
      setPanelError('Only JPEG, PNG, or WebP photos are supported.');
      return;
    }
    setBusy(true);
    setPanelError('');
    try {
      const defaultAlt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
      const url = await uploadHandlerRef.current(file, { alt: defaultAlt, caption: '' });
      editorInstance
        .chain()
        .focus()
        .insertContent({
          type: 'figure',
          attrs: { src: url, alt: defaultAlt, caption: '' },
        })
        .run();
    } catch (err) {
      setPanel('image');
      setPanelError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setBusy(false);
    }
  }

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      LinkExtension.configure({
        openOnClick: false,
        HTMLAttributes: { class: 'text-primary underline font-semibold' },
      }),
      Placeholder.configure({
        placeholder: placeholder ?? 'Write content here or drag & drop a photo…',
      }),
      FigureNode,
      VideoEmbedNode,
      CalloutNode,
    ],
    content: value ?? EMPTY_TIPTAP_DOC,
    editorProps: {
      attributes: {
        class:
          'min-h-[280px] p-4 focus:outline-none prose prose-sm max-w-none dark:prose-invert [&_h2]:text-2xl [&_h2]:font-extrabold [&_h2]:mt-4 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:mt-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-4 [&_blockquote]:border-primary/40 [&_blockquote]:pl-4 [&_blockquote]:italic',
      },
      handleDrop(_view, event) {
        const files = Array.from(event.dataTransfer?.files ?? []);
        const imageFile = files.find((f) => ACCEPTED_IMAGE_TYPES.has(f.type));
        if (!imageFile) return false;
        event.preventDefault();
        void quickUploadIntoEditor(imageFile, editor);
        return true;
      },
      handlePaste(_view, event) {
        const files = Array.from(event.clipboardData?.files ?? []);
        const imageFile = files.find((f) => ACCEPTED_IMAGE_TYPES.has(f.type));
        if (!imageFile) return false;
        event.preventDefault();
        void quickUploadIntoEditor(imageFile, editor);
        return true;
      },
    },
    onUpdate({ editor: ed }) {
      onChange(ed.getJSON() as TipTapDoc);
    },
  });

  useEffect(() => {
    if (!editor) return;
    const current = JSON.stringify(editor.getJSON());
    const incoming = JSON.stringify(value ?? EMPTY_TIPTAP_DOC);
    if (current !== incoming) {
      editor.commands.setContent(value ?? EMPTY_TIPTAP_DOC, { emitUpdate: false });
    }
  }, [editor, value]);

  if (!editor) return null;

  function applyLink() {
    setPanelError('');
    const href = linkUrl.trim();
    if (!href) {
      editor?.chain().focus().unsetLink().run();
      setPanel('none');
      return;
    }
    if (!/^https?:\/\/|^mailto:|^tel:|^\//i.test(href)) {
      setPanelError('Link must start with https://, http://, mailto:, tel:, or /');
      return;
    }
    editor?.chain().focus().extendMarkRange('link').setLink({ href }).run();
    setLinkUrl('');
    setPanel('none');
  }

  function applyVideo() {
    setPanelError('');
    const parsed = parseVideoUrl(videoUrl);
    if (!parsed) {
      setPanelError('Enter a valid YouTube or Vimeo URL.');
      return;
    }
    editor
      ?.chain()
      .focus()
      .insertContent({
        type: 'videoEmbed',
        attrs: {
          src: videoUrl.trim(),
          provider: parsed.provider,
          videoId: parsed.videoId,
          caption: videoCaption.trim(),
        },
      })
      .run();
    setVideoUrl('');
    setVideoCaption('');
    setPanel('none');
  }

  function stageImageFile(file: File | undefined) {
    if (!file) return;
    setPanelError('');
    if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
      setPanelError('Choose a JPEG, PNG, or WebP photo.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPanelError('Photo must be 5 MB or smaller.');
      return;
    }
    setStagedFile(file);
    if (!imgAlt.trim()) {
      setImgAlt(file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '));
    }
  }

  async function confirmUploadImage() {
    if (!stagedFile) {
      setPanelError('Choose or drop a photo first.');
      return;
    }
    setBusy(true);
    setPanelError('');
    try {
      const url = await onUploadImage(stagedFile, {
        alt: imgAlt.trim(),
        caption: imgCaption.trim(),
      });
      editor
        ?.chain()
        .focus()
        .insertContent({
          type: 'figure',
          attrs: { src: url, alt: imgAlt.trim(), caption: imgCaption.trim() },
        })
        .run();
      setStagedFile(null);
      setImgAlt('');
      setImgCaption('');
      setPanel('none');
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function insertGalleryImage(choice: MediaGalleryChoice) {
    editor
      ?.chain()
      .focus()
      .insertContent({
        type: 'figure',
        attrs: {
          src: choice.url,
          alt: imgAlt.trim() || choice.alt || choice.label || '',
          caption: imgCaption.trim() || choice.caption || '',
        },
      })
      .run();
    setImgAlt('');
    setImgCaption('');
    setPanel('none');
  }

  function insertCallout(tone: 'danger_signs' | 'clinical_tip', title: string) {
    editor
      ?.chain()
      .focus()
      .insertContent({
        type: 'callout',
        attrs: { tone, title },
        content: [{ type: 'paragraph', content: [{ type: 'text', text: `${title}: ` }] }],
      })
      .run();
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-center gap-1 border-b bg-muted/40 p-2">
        <Button
          type="button"
          size="sm"
          variant={editor.isActive('bold') ? 'default' : 'ghost'}
          onClick={() => editor.chain().focus().toggleBold().run()}
          aria-label="Bold"
        >
          <Bold className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor.isActive('italic') ? 'default' : 'ghost'}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          aria-label="Italic"
        >
          <Italic className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor.isActive('heading', { level: 2 }) ? 'default' : 'ghost'}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          aria-label="Heading 2"
        >
          <Heading2 className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor.isActive('heading', { level: 3 }) ? 'default' : 'ghost'}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          aria-label="Heading 3"
        >
          <Heading3 className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor.isActive('bulletList') ? 'default' : 'ghost'}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          aria-label="Bullet list"
        >
          <List className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor.isActive('orderedList') ? 'default' : 'ghost'}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          aria-label="Numbered list"
        >
          <ListOrdered className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor.isActive('blockquote') ? 'default' : 'ghost'}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          aria-label="Quote"
        >
          <Quote className="h-4 w-4" />
        </Button>

        <span className="mx-1 h-5 w-px bg-border" />

        <Button
          type="button"
          size="sm"
          variant={panel === 'link' ? 'default' : 'ghost'}
          onClick={() => {
            setPanelError('');
            setPanel(panel === 'link' ? 'none' : 'link');
          }}
          aria-label="Insert link"
        >
          <Link2 className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={panel === 'image' ? 'default' : 'ghost'}
          onClick={() => {
            setPanelError('');
            setPanel(panel === 'image' ? 'none' : 'image');
          }}
          aria-label="Upload photo"
          title="Upload photo (JPEG, PNG, WebP)"
        >
          <ImagePlus className="mr-1 h-4 w-4" />
          <span className="text-xs font-semibold">Photo</span>
        </Button>
        {mediaGallery.length > 0 && (
          <Button
            type="button"
            size="sm"
            variant={panel === 'library' ? 'default' : 'ghost'}
            onClick={() => {
              setPanelError('');
              setPanel(panel === 'library' ? 'none' : 'library');
            }}
            aria-label="Choose from photo library"
            title="Choose from photo library"
          >
            <Images className="mr-1 h-4 w-4" />
            <span className="text-xs font-semibold">Library</span>
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant={panel === 'video' ? 'default' : 'ghost'}
          onClick={() => {
            setPanelError('');
            setPanel(panel === 'video' ? 'none' : 'video');
          }}
          aria-label="Embed YouTube or Vimeo video"
        >
          <Video className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => insertCallout('clinical_tip', 'Clinical note')}
          title="Insert Clinical Tip"
        >
          <Info className="h-4 w-4 text-teal" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => insertCallout('danger_signs', 'Danger signs — seek urgent care')}
          title="Insert Danger Signs"
        >
          <AlertTriangle className="h-4 w-4 text-destructive" />
        </Button>

        <span className="mx-1 h-5 w-px bg-border" />

        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          aria-label="Undo"
        >
          <Undo2 className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          aria-label="Redo"
        >
          <Redo2 className="h-4 w-4" />
        </Button>

        {busy && (
          <span className="ml-auto inline-flex items-center gap-1.5 px-2 text-xs font-medium text-primary">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Uploading photo…
          </span>
        )}
      </div>

      {panel === 'link' && (
        <div className="flex flex-wrap items-center gap-2 border-b bg-muted/20 p-3">
          <Input
            placeholder="https://example.org"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            className="max-w-sm"
          />
          <Button type="button" size="sm" onClick={applyLink}>
            Apply link
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setPanel('none')}>
            Cancel
          </Button>
          {panelError && <p className="w-full text-xs text-destructive">{panelError}</p>}
        </div>
      )}

      {panel === 'image' && (
        <div className="space-y-3 border-b bg-muted/20 p-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDraggingOver(true);
            }}
            onDragLeave={() => setDraggingOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDraggingOver(false);
              stageImageFile(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
              draggingOver ? 'border-primary bg-primary/10' : 'hover:border-primary/60 hover:bg-muted/40'
            }`}
          >
            {stagedPreview ? (
              <img
                src={stagedPreview}
                alt={imgAlt || 'Selected photo preview'}
                className="max-h-44 rounded-lg object-contain"
              />
            ) : (
              <>
                <Upload className="mb-2 h-6 w-6 text-primary" />
                <p className="text-sm font-semibold">
                  Click to choose a photo, or drag & drop here
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  JPEG, PNG, or WebP up to 5 MB (you can also paste images directly into the editor)
                </p>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={(e) => stageImageFile(e.target.files?.[0])}
              className="hidden"
            />
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              placeholder="Caption (shown under photo)"
              value={imgCaption}
              onChange={(e) => setImgCaption(e.target.value)}
            />
            <Input
              placeholder="Alt text (accessibility description)"
              value={imgAlt}
              onChange={(e) => setImgAlt(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={busy || !stagedFile}
              onClick={() => void confirmUploadImage()}
            >
              {busy ? (
                <>
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  Uploading…
                </>
              ) : (
                <>
                  <ImagePlus className="mr-1.5 h-4 w-4" />
                  Upload & insert photo
                </>
              )}
            </Button>
            {stagedFile && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => setStagedFile(null)}
              >
                Choose another file
              </Button>
            )}
            <Button type="button" size="sm" variant="ghost" onClick={() => setPanel('none')}>
              Close
            </Button>
          </div>
          {panelError && <p className="text-xs text-destructive">{panelError}</p>}
        </div>
      )}

      {panel === 'library' && (
        <div className="space-y-3 border-b bg-muted/20 p-4">
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              placeholder="Optional caption override"
              value={imgCaption}
              onChange={(e) => setImgCaption(e.target.value)}
            />
            <Input
              placeholder="Optional alt text override"
              value={imgAlt}
              onChange={(e) => setImgAlt(e.target.value)}
            />
          </div>
          <div className="grid max-h-56 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-5">
            {mediaGallery.map((item) => (
              <button
                key={item.url}
                type="button"
                onClick={() => insertGalleryImage(item)}
                className="group overflow-hidden rounded-lg border bg-background text-left transition-all hover:border-primary hover:ring-2 hover:ring-primary/30"
                title={item.label || item.alt || item.url}
              >
                <img
                  src={resolveMediaUrl(item.url)}
                  alt={item.alt || item.label || ''}
                  className="h-20 w-full object-cover"
                  loading="lazy"
                />
                <p className="truncate px-1.5 py-1 text-[11px] text-muted-foreground group-hover:text-foreground">
                  {item.label || item.alt || 'Insert photo'}
                </p>
              </button>
            ))}
          </div>
          <Button type="button" size="sm" variant="ghost" onClick={() => setPanel('none')}>
            Close
          </Button>
        </div>
      )}

      {panel === 'video' && (
        <div className="grid gap-2 border-b bg-muted/20 p-3 sm:grid-cols-2">
          <Input
            placeholder="YouTube or Vimeo URL (e.g. https://youtu.be/...)"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
          />
          <Input
            placeholder="Video caption (optional)"
            value={videoCaption}
            onChange={(e) => setVideoCaption(e.target.value)}
          />
          <div className="flex items-center gap-2 sm:col-span-2">
            <Button type="button" size="sm" onClick={applyVideo}>
              Embed video
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setPanel('none')}>
              Cancel
            </Button>
          </div>
          {panelError && <p className="text-xs text-destructive sm:col-span-2">{panelError}</p>}
        </div>
      )}

      <EditorContent editor={editor} />
    </div>
  );
}
