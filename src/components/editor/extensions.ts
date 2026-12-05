import { Node, mergeAttributes } from '@tiptap/core';
import { resolveMediaUrl } from '@/lib/sauti-api';

export function parseVideoUrl(
  rawUrl: string,
): { provider: 'youtube' | 'vimeo'; videoId: string; embedUrl: string } | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0] ?? '';
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return {
          provider: 'youtube',
          videoId: id,
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
        };
      }
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const id =
        url.searchParams.get('v') ??
        (url.pathname.startsWith('/embed/') ? url.pathname.split('/')[2] : '') ??
        (url.pathname.startsWith('/shorts/') ? url.pathname.split('/')[2] : '') ??
        '';
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return {
          provider: 'youtube',
          videoId: id,
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
        };
      }
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const segments = url.pathname.split('/').filter(Boolean);
      const id = segments[segments.length - 1] ?? '';
      if (/^\d{5,15}$/.test(id)) {
        return {
          provider: 'vimeo',
          videoId: id,
          embedUrl: `https://player.vimeo.com/video/${id}`,
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}

export const FigureNode = Node.create({
  name: 'figure',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: '' },
      alt: { default: '' },
      caption: { default: '' },
    };
  },

  parseHTML() {
    return [{ tag: 'figure[data-sauti-figure]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const src = resolveMediaUrl(String(HTMLAttributes['src'] ?? ''));
    const alt = String(HTMLAttributes['alt'] ?? '');
    const caption = String(HTMLAttributes['caption'] ?? '');
    return [
      'figure',
      mergeAttributes({ 'data-sauti-figure': 'true', class: 'my-5 overflow-hidden rounded-2xl border bg-muted/30' }),
      ['img', { src, alt, class: 'max-h-96 w-full object-cover' }],
      ...(caption
        ? [['figcaption', { class: 'px-4 py-2.5 text-center text-xs text-muted-foreground' }, caption]]
        : []),
    ];
  },
});

export const VideoEmbedNode = Node.create({
  name: 'videoEmbed',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: '' },
      provider: { default: 'youtube' },
      videoId: { default: '' },
      caption: { default: '' },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-sauti-video]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const rawSrc = String(HTMLAttributes['src'] ?? '');
    const parsed = parseVideoUrl(rawSrc);
    const embedUrl = parsed?.embedUrl ?? '';
    const caption = String(HTMLAttributes['caption'] ?? '');
    return [
      'div',
      mergeAttributes({ 'data-sauti-video': 'true', class: 'my-5 overflow-hidden rounded-2xl border bg-muted/30' }),
      [
        'div',
        { class: 'aspect-video w-full bg-black' },
        [
          'iframe',
          {
            src: embedUrl,
            class: 'h-full w-full border-0',
            allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
            allowfullscreen: 'true',
          },
        ],
      ],
      ...(caption
        ? [['p', { class: 'px-4 py-2.5 text-center text-xs text-muted-foreground' }, caption]]
        : []),
    ];
  },
});

export const CalloutNode = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',

  addAttributes() {
    return {
      tone: { default: 'clinical_tip' },
      title: { default: 'Clinical note' },
    };
  },

  parseHTML() {
    return [{ tag: 'aside[data-sauti-callout]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const tone = String(HTMLAttributes['tone'] ?? 'clinical_tip');
    const bg =
      tone === 'danger_signs'
        ? 'border-l-4 border-destructive bg-pink/60 p-4 rounded-r-xl my-4'
        : tone === 'reminder'
          ? 'border-l-4 border-primary bg-lavender/60 p-4 rounded-r-xl my-4'
          : 'border-l-4 border-teal bg-mint/60 p-4 rounded-r-xl my-4';
    return ['aside', mergeAttributes({ 'data-sauti-callout': tone, class: bg }), 0];
  },
});
