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
  Info,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Undo2,
  Video,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EMPTY_TIPTAP_DOC, type TipTapDoc } from '@/lib/sauti-api';
import { CalloutNode, FigureNode, VideoEmbedNode, parseVideoUrl } from './extensions';

type Props = {
  value: TipTapDoc;
  onChange: (doc: TipTapDoc) => void;
  onUploadImage: (file: File, meta: { alt: string; caption: string }) => Promise<string>;
  placeholder?: string;
};

export function SautiRichEditor({ value, onChange, onUploadImage, placeholder }: Props) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [panel, setPanel] = useState<'none' | 'link' | 'image' | 'video'>('none');
  const [linkUrl, setLinkUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoCaption, setVideoCaption] = useState('');
  const [imgAlt, setImgAlt] = useState('');
  const [imgCaption, setImgCaption] = useState('');
  const [busy, setBusy] = useState(false);
  const [panelError, setPanelError] = useState('');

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
        placeholder: placeholder ?? 'Write your lesson content here…',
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

  async function handleImagePicked(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setPanelError('');
    try {
      const url = await onUploadImage(file, { alt: imgAlt.trim(), caption: imgCaption.trim() });
      editor
        ?.chain()
        .focus()
        .insertContent({
          type: 'figure',
          attrs: { src: url, alt: imgAlt.trim(), caption: imgCaption.trim() },
        })
        .run();
      setImgAlt('');
      setImgCaption('');
      setPanel('none');
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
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
          aria-label="Upload photo with caption"
        >
          <ImagePlus className="h-4 w-4" />
        </Button>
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
      </div>

      {panel === 'link' && (
        <div className="flex flex-wrap items-center gap-2 border-b bg-muted/20 p-3">
          <Input
            placeholder="https://example.org"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            className="max-w-sm"
          />
          <Button type="button" size="sm" onClick={applyLink}>Apply link</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setPanel('none')}>Cancel</Button>
          {panelError && <p className="w-full text-xs text-destructive">{panelError}</p>}
        </div>
      )}

      {panel === 'image' && (
        <div className="grid gap-2 border-b bg-muted/20 p-3 sm:grid-cols-2">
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
          <div className="flex items-center gap-2 sm:col-span-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={(e) => void handleImagePicked(e.target.files?.[0])}
              className="text-sm"
            />
            {busy && <span className="text-xs text-muted-foreground">Uploading…</span>}
            <Button type="button" size="sm" variant="ghost" onClick={() => setPanel('none')}>
              Close
            </Button>
          </div>
          {panelError && <p className="text-xs text-destructive sm:col-span-2">{panelError}</p>}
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
            <Button type="button" size="sm" onClick={applyVideo}>Embed video</Button>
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
