import { extractImageFromHtml, splitTitleAndSource, stripHtml, summarizeNewsText } from "@/lib/news/summarize";
import type { NewsCategory, NewsItem } from "@/lib/news/types";

type RawRssItem = {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  sourceName: string | null;
  imageUrl: string | null;
};

export function parseRssItems(xml: string): RawRssItem[] {
  const items: RawRssItem[] = [];
  const itemBlocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
  for (const block of itemBlocks) {
    const title = readTag(block, "title");
    const link = readTag(block, "link");
    if (!title || !link) {
      continue;
    }
    const description = readTag(block, "description") ?? "";
    const pubDate = readTag(block, "pubDate") ?? "";
    const sourceName = readTag(block, "source");
    const media =
      readAttr(block, "media:content", "url") ??
      readAttr(block, "media:thumbnail", "url") ??
      readAttr(block, "enclosure", "url") ??
      extractImageFromHtml(description);

    items.push({
      title,
      link: stripHtml(link),
      description,
      pubDate,
      sourceName: sourceName ? stripHtml(sourceName) : null,
      imageUrl: media,
    });
  }
  return items;
}

export function toNewsItem(
  raw: RawRssItem,
  category: NewsCategory,
  imageFallback: string,
  index: number,
): NewsItem | null {
  const { title, sourceName: titleSource } = splitTitleAndSource(raw.title);
  if (!title || !raw.link.startsWith("http")) {
    return null;
  }
  const sourceName = raw.sourceName || titleSource || "원문 언론사";
  const publishedAt = parsePubDate(raw.pubDate);
  return {
    id: `${category}-${hashId(`${raw.link}:${title}`)}-${index}`,
    category,
    title,
    summary: summarizeNewsText(raw.description, title),
    sourceName,
    sourceUrl: raw.link,
    imageUrl: raw.imageUrl,
    imageFallback,
    publishedAt,
  };
}

function readTag(block: string, tag: string): string | null {
  const cdata = new RegExp(`<${tag}\\b[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]><\\/${tag}>`, "i").exec(block);
  if (cdata?.[1] != null) {
    return cdata[1].trim();
  }
  const plain = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i").exec(block);
  return plain?.[1]?.trim() ?? null;
}

function readAttr(block: string, tag: string, attr: string): string | null {
  const match = new RegExp(`<${tag}\\b[^>]*\\s${attr}=["']([^"']+)["'][^>]*/?>`, "i").exec(block);
  return match?.[1]?.trim() ?? null;
}

function parsePubDate(value: string): string | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toISOString();
}

function hashId(value: string): string {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash.toString(36);
}
