import { RichContentRenderer } from './RichContentRenderer';
import { parseRichOrMarkdownToTipTap } from '@/lib/learning';

export function ArticleBodyRenderer({
  contentRichOrMarkdown,
  paragraphs,
}: {
  contentRichOrMarkdown?: string;
  paragraphs: string[];
}) {
  const doc = parseRichOrMarkdownToTipTap(contentRichOrMarkdown, paragraphs);
  return <RichContentRenderer doc={doc} />;
}
