import type { ReactNode } from 'react';
import { AlertTriangle, Info, Sparkles } from 'lucide-react';
import { resolveMediaUrl, type TipTapDoc, type TipTapNode } from '@/lib/sauti-api';
import { parseVideoUrl } from './extensions';

function renderMarks(text: string, marks?: TipTapNode['marks']): ReactNode {
  let content: ReactNode = text;
  for (const mark of marks ?? []) {
    if (mark.type === 'bold') content = <strong>{content}</strong>;
    else if (mark.type === 'italic') content = <em>{content}</em>;
    else if (mark.type === 'strike') content = <s>{content}</s>;
    else if (mark.type === 'underline') content = <u>{content}</u>;
    else if (mark.type === 'link') {
      const href = typeof mark.attrs?.['href'] === 'string' ? mark.attrs['href'] : '';
      const safe =
        href.startsWith('https://') ||
        href.startsWith('http://') ||
        href.startsWith('mailto:') ||
        href.startsWith('tel:') ||
        (href.startsWith('/') && !href.startsWith('//'));
      if (safe) {
        content = (
          <a
            href={href}
            target={href.startsWith('http') ? '_blank' : undefined}
            rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
            className="font-semibold text-primary underline underline-offset-4 hover:opacity-80"
          >
            {content}
          </a>
        );
      }
    }
  }
  return content;
}

function renderNode(node: TipTapNode, key: string): ReactNode {
  const children = (node.content ?? []).map((child, idx) => renderNode(child, `${key}-${idx}`));

  switch (node.type) {
    case 'doc':
      return <div key={key} className="space-y-4">{children}</div>;
    case 'text':
      return <span key={key}>{renderMarks(node.text ?? '', node.marks)}</span>;
    case 'hardBreak':
      return <br key={key} />;
    case 'horizontalRule':
      return <hr key={key} className="my-6 border-border" />;
    case 'paragraph':
      return <p key={key} className="text-base leading-relaxed text-foreground/90">{children}</p>;
    case 'heading': {
      const level = Number(node.attrs?.['level'] ?? 2);
      if (level <= 2) {
        return <h2 key={key} className="mt-6 font-display text-2xl font-extrabold text-plum dark:text-foreground">{children}</h2>;
      }
      return <h3 key={key} className="mt-5 font-display text-xl font-bold text-foreground">{children}</h3>;
    }
    case 'bulletList':
      return <ul key={key} className="list-disc space-y-2 pl-6 text-base leading-relaxed">{children}</ul>;
    case 'orderedList':
      return <ol key={key} className="list-decimal space-y-2 pl-6 text-base leading-relaxed">{children}</ol>;
    case 'listItem':
      return <li key={key}>{children}</li>;
    case 'blockquote':
      return (
        <blockquote key={key} className="border-l-4 border-primary/50 bg-muted/40 px-4 py-3 italic text-muted-foreground">
          {children}
        </blockquote>
      );
    case 'figure': {
      const rawSrc = typeof node.attrs?.['src'] === 'string' ? node.attrs['src'] : '';
      const src = resolveMediaUrl(rawSrc);
      const alt = typeof node.attrs?.['alt'] === 'string' ? node.attrs['alt'] : '';
      const caption = typeof node.attrs?.['caption'] === 'string' ? node.attrs['caption'] : '';
      if (!src) return null;
      return (
        <figure key={key} className="my-6 overflow-hidden rounded-2xl border bg-card shadow-sm">
          <img src={src} alt={alt} className="max-h-[460px] w-full object-cover" loading="lazy" />
          {caption && (
            <figcaption className="border-t bg-muted/30 px-4 py-2.5 text-center text-xs text-muted-foreground">
              {caption}
            </figcaption>
          )}
        </figure>
      );
    }
    case 'videoEmbed': {
      const rawSrc = typeof node.attrs?.['src'] === 'string' ? node.attrs['src'] : '';
      const parsed = parseVideoUrl(rawSrc);
      const caption = typeof node.attrs?.['caption'] === 'string' ? node.attrs['caption'] : '';
      if (!parsed) return null;
      return (
        <figure key={key} className="my-6 overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="aspect-video w-full bg-black">
            <iframe
              src={parsed.embedUrl}
              title={caption || 'Educational video'}
              className="h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
          {caption && (
            <figcaption className="border-t bg-muted/30 px-4 py-2.5 text-center text-xs text-muted-foreground">
              {caption}
            </figcaption>
          )}
        </figure>
      );
    }
    case 'callout': {
      const tone = typeof node.attrs?.['tone'] === 'string' ? node.attrs['tone'] : 'clinical_tip';
      const title = typeof node.attrs?.['title'] === 'string' ? node.attrs['title'] : '';
      const style =
        tone === 'danger_signs'
          ? 'border-destructive/60 bg-pink/60 dark:bg-destructive/15'
          : tone === 'reminder'
            ? 'border-primary/60 bg-lavender/60 dark:bg-primary/15'
            : 'border-teal/60 bg-mint/60 dark:bg-teal/15';
      const Icon =
        tone === 'danger_signs' ? AlertTriangle : tone === 'reminder' ? Sparkles : Info;
      return (
        <aside key={key} className={`my-5 rounded-2xl border-l-4 p-4 ${style}`}>
          {title && (
            <p className="mb-1.5 flex items-center gap-2 text-sm font-bold text-foreground">
              <Icon className="h-4 w-4 shrink-0" />
              {title}
            </p>
          )}
          <div className="space-y-2 text-sm">{children}</div>
        </aside>
      );
    }
    default:
      return null;
  }
}

export function RichContentRenderer({ doc }: { doc: TipTapDoc | undefined }) {
  if (!doc || doc.type !== 'doc') return null;
  return <div className="sauti-rich-content">{renderNode(doc, 'root')}</div>;
}
