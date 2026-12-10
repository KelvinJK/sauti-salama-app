import { articles, type Article } from './content';
import type { Lang } from './i18n';
import {
  EMPTY_TIPTAP_DOC,
  resolveMediaUrl,
  type CourseTopic,
  type PublicArticle,
  type TipTapDoc,
  type TipTapNode,
} from './sauti-api';

export const LEARNING_TOPICS: CourseTopic[] = [
  'maternal',
  'menstrual',
  'reproductive',
  'child',
  'nutrition',
];

export const TOPIC_LABELS: Record<CourseTopic | 'all', Record<Lang, string>> = {
  all: { en: 'All topics', sw: 'Mada zote' },
  maternal: { en: 'Maternal health', sw: 'Afya ya mama' },
  menstrual: { en: 'Menstrual health', sw: 'Afya ya hedhi' },
  reproductive: { en: 'Reproductive health', sw: 'Afya ya uzazi' },
  child: { en: 'Child health', sw: 'Afya ya mtoto' },
  nutrition: { en: 'Nutrition', sw: 'Lishe' },
};

export const TOPIC_TONES: Record<string, string> = {
  reproductive: 'bg-lavender',
  menstrual: 'bg-pink',
  maternal: 'bg-peach',
  child: 'bg-mint',
  nutrition: 'bg-peach',
};

export function topicCoverUrl(topic: string, explicitCoverUrl?: string): string {
  if (explicitCoverUrl && explicitCoverUrl.trim()) {
    return resolveMediaUrl(explicitCoverUrl.trim());
  }
  if ((LEARNING_TOPICS as readonly string[]).includes(topic)) {
    return resolveMediaUrl(`/care/images/cover-${topic}.png`);
  }
  return '';
}

export function fallbackArticleToPublic(a: Article): PublicArticle {
  return {
    id: `fallback-${a.slug}`,
    articleCode: null,
    slug: a.slug,
    topic: a.topic,
    category: TOPIC_LABELS[a.topic].en,
    subcategory: '',
    lifeStage: 'all',
    titleEn: a.title.en,
    titleSw: a.title.sw,
    summaryEn: a.summary.en,
    summarySw: a.summary.sw,
    bodyEn: a.body.en,
    bodySw: a.body.sw,
    contentMarkdownEn: '',
    contentMarkdownSw: '',
    coverImageUrl: `/care/images/cover-${a.topic}.png`,
    coverImageFilename: `cover-${a.topic}.png`,
    imageSourceUrl: '',
    imageProvider: 'Sauti Salama',
    imageLicense: '',
    imageLicenseUrl: '',
    imageAltEn: a.title.en,
    imageAltSw: a.title.sw,
    readingTimeMinutes: 2,
    references: [],
    disclaimerEn:
      'This article is for general health education. It does not replace individual advice from a qualified health professional.',
    disclaimerSw:
      'Makala hii ni kwa ajili ya elimu ya afya kwa ujumla. Haichukui nafasi ya ushauri wa mtaalamu wa afya.',
    status: 'published',
    reviewStatus: 'pending',
    createdAt: '',
  };
}

export function mergePublicArticles(apiArticles: PublicArticle[] | undefined): PublicArticle[] {
  if (apiArticles && apiArticles.length > 0) {
    return apiArticles;
  }
  return articles.map(fallbackArticleToPublic);
}

const MD_IMAGE_LINE = /^!\[([^\]]*)\]\(([^\s)]+)(?:\s+"([^"]*)")?\)\s*$/;

/**
 * Converts TipTap JSON, Markdown (with headings, bullet lists, and ![alt](url "caption") photos),
 * or plain string paragraphs into a TipTapDoc for unified rich rendering & editing.
 */
export function parseRichOrMarkdownToTipTap(
  rawContent: string | undefined,
  fallbackParagraphs: string[] = [],
): TipTapDoc {
  const trimmed = (rawContent ?? '').trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as TipTapDoc;
      if (parsed && parsed.type === 'doc' && Array.isArray(parsed.content)) {
        return parsed;
      }
    } catch {
      // fall through to markdown / paragraphs parser
    }
  }

  if (trimmed.length > 0) {
    const lines = trimmed.split(/\r?\n/);
    const nodes: TipTapNode[] = [];
    let bulletItems: TipTapNode[] = [];
    let paragraphLines: string[] = [];

    const flushParagraph = () => {
      if (paragraphLines.length === 0) return;
      const text = paragraphLines.join(' ').trim();
      paragraphLines = [];
      if (text) {
        nodes.push({ type: 'paragraph', content: [{ type: 'text', text }] });
      }
    };

    const flushBullets = () => {
      if (bulletItems.length === 0) return;
      nodes.push({ type: 'bulletList', content: bulletItems });
      bulletItems = [];
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        flushParagraph();
        flushBullets();
        continue;
      }

      const imgMatch = MD_IMAGE_LINE.exec(line);
      if (imgMatch) {
        flushParagraph();
        flushBullets();
        nodes.push({
          type: 'figure',
          attrs: {
            alt: imgMatch[1] ?? '',
            src: imgMatch[2] ?? '',
            caption: imgMatch[3] ?? '',
          },
        });
        continue;
      }

      if (line.startsWith('### ')) {
        flushParagraph();
        flushBullets();
        nodes.push({
          type: 'heading',
          attrs: { level: 3 },
          content: [{ type: 'text', text: line.slice(4).trim() }],
        });
        continue;
      }

      if (line.startsWith('## ') || line.startsWith('# ')) {
        flushParagraph();
        flushBullets();
        const headingText = line.replace(/^#{1,2}\s+/, '').trim();
        nodes.push({
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: headingText }],
        });
        continue;
      }

      if (line.startsWith('- ') || line.startsWith('* ')) {
        flushParagraph();
        bulletItems.push({
          type: 'listItem',
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: line.slice(2).trim() }],
            },
          ],
        });
        continue;
      }

      flushBullets();
      paragraphLines.push(line);
    }

    flushParagraph();
    flushBullets();

    if (nodes.length > 0) {
      return { type: 'doc', content: nodes };
    }
  }

  const cleanFallback = fallbackParagraphs.map((p) => p.trim()).filter(Boolean);
  if (cleanFallback.length > 0) {
    return {
      type: 'doc',
      content: cleanFallback.map((text) => ({
        type: 'paragraph',
        content: [{ type: 'text', text }],
      })),
    };
  }

  return EMPTY_TIPTAP_DOC;
}

function collectNodeText(node: TipTapNode): string {
  if (node.type === 'text') return node.text ?? '';
  if (!node.content) return '';
  return node.content.map(collectNodeText).join('');
}

/**
 * Extracts plain-text paragraphs from a TipTapDoc so the API's required `bodyEn` / `bodySw`
 * arrays stay populated for plain-text readers, search, and mobile clients.
 */
export function extractParagraphsFromTipTap(doc: TipTapDoc, fallbackTitle = ''): string[] {
  const paragraphs: string[] = [];
  for (const node of doc.content ?? []) {
    if (node.type === 'figure') {
      const caption = typeof node.attrs?.['caption'] === 'string' ? node.attrs['caption'].trim() : '';
      if (caption) paragraphs.push(caption);
      continue;
    }
    const text = collectNodeText(node).replace(/\s+/g, ' ').trim();
    if (text) paragraphs.push(text);
  }
  if (paragraphs.length === 0 && fallbackTitle.trim()) {
    return [fallbackTitle.trim()];
  }
  return paragraphs.slice(0, 50);
}
