import { prisma } from "./prisma";
import { analyzeArticle } from "./ai";

export type PipelineResult = {
  runId: number;
  fetched: number;
  processed: number;
  errors: number;
  log: string[];
};

function textFromXml(xml: string, tag: string): string | null {
  // Extract the first <tag ...>...</tag> or <tag .../> value, CDATA-aware.
  const match =
    xml.match(new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]></${tag}>`, "i")) ??
    xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  if (!match) return null;
  return match[1]
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

type FeedItem = { title: string; url: string; content: string; publishedAt: Date | null };

function parseRssItems(xml: string): FeedItem[] {
  const items: FeedItem[] = [];
  const blocks = xml.split(/<(item|entry)[\s>]/i).slice(1);
  for (let i = 0; i < blocks.length; i += 2) {
    const block = blocks[i];
    const title = textFromXml(block, "title");
    let link = textFromXml(block, "link");
    if (!link) {
      const href = block.match(/<link[^>]*href=["']([^"']+)["']/i);
      link = href?.[1] ?? null;
    }
    const content =
      textFromXml(block, "content:encoded") ??
      textFromXml(block, "description") ??
      textFromXml(block, "summary") ??
      textFromXml(block, "content") ??
      "";
    const dateStr =
      textFromXml(block, "pubDate") ?? textFromXml(block, "updated") ?? textFromXml(block, "published");
    const publishedAt = dateStr && !isNaN(Date.parse(dateStr)) ? new Date(dateStr) : null;
    if (title && link) items.push({ title, url: link, content, publishedAt });
  }
  return items;
}

export async function runIngestionPipeline(): Promise<PipelineResult> {
  const run = await prisma.pipelineRun.create({ data: {} });
  const log: string[] = [];
  let fetched = 0;
  let processed = 0;
  let errors = 0;

  const sources = await prisma.source.findMany({ where: { active: true } });

  for (const source of sources) {
    if (!source.rssUrl) continue;
    try {
      const res = await fetch(source.rssUrl, { headers: { "User-Agent": "PolicyPulse/1.0" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      const items = parseRssItems(xml);
      log.push(`${source.name}: fetched ${items.length} items`);

      for (const item of items) {
        fetched++;
        const exists = await prisma.article.findUnique({ where: { url: item.url } });
        if (exists) continue;

        const analysis = await analyzeArticle(item.title, item.content || item.title);
        const topic = await prisma.topic.findUnique({ where: { slug: analysis.topic } });

        await prisma.article.create({
          data: {
            title: item.title,
            url: item.url,
            sourceId: source.id,
            topicId: topic?.id ?? null,
            summary: analysis.summary,
            content: item.content,
            publishedAt: item.publishedAt,
            biasScore: analysis.biasScore,
            biasLean: analysis.biasLean,
            aiProcessed: true,
          },
        });
        processed++;
      }
    } catch (err) {
      errors++;
      log.push(`${source.name}: ERROR ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  await prisma.pipelineRun.update({
    where: { id: run.id },
    data: { finishedAt: new Date(), fetched, processed, errors, log: log.join("\n") },
  });

  return { runId: run.id, fetched, processed, errors, log };
}
