import "server-only";

import { parseRssItems, toNewsItem } from "@/lib/news/parse-rss";
import { NEWS_FEEDS } from "@/lib/news/sources";
import type { NewsItem } from "@/lib/news/types";

const REVALIDATE_SECONDS = 1800;
const FETCH_TIMEOUT_MS = 8000;

export async function loadNewsDigest(): Promise<NewsItem[]> {
  try {
    const batches = await Promise.all(NEWS_FEEDS.map((feed) => loadFeed(feed)));
    const merged = dedupeByTitle(batches.flat());
    return merged
      .sort((left, right) => {
        const leftTime = left.publishedAt ? Date.parse(left.publishedAt) : 0;
        const rightTime = right.publishedAt ? Date.parse(right.publishedAt) : 0;
        return rightTime - leftTime;
      })
      .slice(0, 14);
  } catch {
    return [];
  }
}

async function loadFeed(feed: (typeof NEWS_FEEDS)[number]): Promise<NewsItem[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const response = await fetch(feed.url, {
        signal: controller.signal,
        next: { revalidate: REVALIDATE_SECONDS },
        headers: {
          Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
          "User-Agent": "WhicHOneNewsBot/1.0 (+https://whichone.app)",
        },
      });
      if (!response.ok) {
        return [];
      }
      const xml = await response.text();
      return parseRssItems(xml)
        .slice(0, feed.take + 2)
        .map((item, index) => toNewsItem(item, feed.category, feed.imageFallback, index))
        .filter((item): item is NewsItem => Boolean(item))
        .slice(0, feed.take);
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return [];
  }
}

function dedupeByTitle(items: NewsItem[]): NewsItem[] {
  const seen = new Set<string>();
  const result: NewsItem[] = [];
  for (const item of items) {
    const key = item.title.replace(/\s+/g, "").toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(item);
  }
  return result;
}
