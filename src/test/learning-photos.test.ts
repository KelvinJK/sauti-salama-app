import { describe, expect, it } from 'vitest';
import {
  extractParagraphsFromTipTap,
  parseRichOrMarkdownToTipTap,
  topicCoverUrl,
} from '@/lib/learning';
import { getSautiApiUrl, resolveMediaUrl } from '@/lib/sauti-api';

describe('Learning photo URLs and rich article serialization', () => {
  it('resolves API-hosted cover, care, and inline media URLs against Sauti API', () => {
    const apiBase = getSautiApiUrl();
    expect(resolveMediaUrl('/content/media/abc/file')).toBe(`${apiBase}/content/media/abc/file`);
    expect(resolveMediaUrl('/content/covers/cover-1.png')).toBe(
      `${apiBase}/content/covers/cover-1.png`,
    );
    expect(resolveMediaUrl('/care/images/nut-001.jpg')).toBe(`${apiBase}/care/images/nut-001.jpg`);
    expect(topicCoverUrl('maternal', '')).toBe(`${apiBase}/care/images/cover-maternal.png`);
  });

  it('parses TipTap JSON with inline captioned figure photos and extracts plain paragraphs', () => {
    const richDoc = {
      type: 'doc' as const,
      content: [
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Balanced meal' }],
        },
        {
          type: 'figure',
          attrs: {
            src: '/content/media/123/file',
            alt: 'Plate of local vegetables and beans',
            caption: 'Combine beans, leafy greens, and whole grains.',
          },
        },
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Drink safe water throughout the day.' }],
        },
      ],
    };

    const parsed = parseRichOrMarkdownToTipTap(JSON.stringify(richDoc), []);
    expect(parsed.content[1]?.type).toBe('figure');
    expect(parsed.content[1]?.attrs?.['src']).toBe('/content/media/123/file');

    const extracted = extractParagraphsFromTipTap(parsed);
    expect(extracted).toEqual([
      'Balanced meal',
      'Combine beans, leafy greens, and whole grains.',
      'Drink safe water throughout the day.',
    ]);
  });

  it('parses Markdown headings, bullet lists, and inline markdown photo syntax into TipTap nodes', () => {
    const md = [
      'Intro paragraph.',
      '',
      '## Key foods',
      '',
      '![Iron rich greens](/care/images/nut-002.jpg "Cooked mchicha and beans")',
      '',
      '- Beans and lentils',
      '- Dark leafy greens',
    ].join('\n');

    const doc = parseRichOrMarkdownToTipTap(md, []);
    expect(doc.content.map((n) => n.type)).toEqual([
      'paragraph',
      'heading',
      'figure',
      'bulletList',
    ]);
    expect(doc.content[2]?.attrs).toEqual({
      alt: 'Iron rich greens',
      src: '/care/images/nut-002.jpg',
      caption: 'Cooked mchicha and beans',
    });
  });
});
