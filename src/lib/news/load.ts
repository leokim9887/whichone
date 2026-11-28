import "server-only";

import { newsIdFromUrl } from "@/lib/news/id";
import { getSampleNews } from "@/lib/news/sample";
import {
  isNaverNewsConfigured,
  isNewsApiConfigured,
  NEWS_QUERIES,
  type NewsQuery,
} from "@/lib/news/sources";
import { guessSourceName, stripHtml, summarizeNewsText } from "@/lib/news/summarize";
import type { NewsDigestResult, NewsItem } from "@/lib/news/types";

const REVALIDATE_SECONDS = 3600;
const FETCH_TIMEOUT_MS = 8000;

export async function loadNewsDigest(): Promise<NewsDigestResult> {
  if (!isNewsApiConfigured()) {
    const samples = getSampleNews();
    return {
      items: samples,
      today: pickTodayNews(samples),
      source: "sample",
      configured: false,
    };
  }

  try {
    const batches = await Promise.all(
      NEWS_QUERIES.map((query) => (isNaverNewsConfigured() ? loadNaverQuery(query) : loadGNewsQuery(query))),
    );
    const items = dedupeByTitle(batches.flat())
      .sort((left, right) => {
        const leftTime = left.publishedAt ? Date.parse(left.publishedAt) : 0;
        const rightTime = right.publishedAt ? Date.parse(right.publishedAt) : 0;
        return rightTime - leftTime;
      })
      .slice(0, 20);

    if (items.length === 0) {
      const samples = getSampleNews();
      return {
        items: samples,
        today: pickTodayNews(samples),
        source: "sample",
        configured: true,
      };
    }

    return {
      items,
      today: pickTodayNews(items),
      source: "api",
      configured: true,
    };
  } catch {
    const samples = getSampleNews();
    return {
      items: samples,
      today: pickTodayNews(samples),
      source: "sample",
      configured: isNewsApiConfigured(),
    };
  }
}

export async function loadNewsById(id: string): Promise<NewsItem | null> {
  const digest = await loadNewsDigest();
  return digest.items.find((item) => item.id === id) ?? null;
}

function pickTodayNews(items: NewsItem[]): NewsItem[] {
  const picked: NewsItem[] = [];
  const used = new Set<string>();
  for (const query of NEWS_QUERIES) {
    const match = items.find((item) => item.category === query.category && !used.has(item.id));
    if (match) {
      used.add(match.id);
      picked.push(match);
    }
  }
  return picked.slice(0, 5);
}

async function loadNaverQuery(query: NewsQuery): Promise<NewsItem[]> {
  const clientId = process.env.NAVER_CLIENT_ID?.trim();
  const clientSecret = process.env.NAVER_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return [];
  }

  // 2026~ : 검색 API는 개발자센터가 아니라 NAVER API HUB에서 발급/호출
  const url = `https://naverapihub.apigw.ntruss.com/search/v1/news?query=${encodeURIComponent(query.query)}&display=${query.take + 2}&sort=date&format=json`;
  const payload = await fetchJson<{
    items?: Array<{
      title?: string;
      originallink?: string;
      link?: string;
      description?: string;
      pubDate?: string;
    }>;
  }>(url, {
    "X-NCP-APIGW-API-KEY-ID": clientId,
    "X-NCP-APIGW-API-KEY": clientSecret,
  });
  if (!payload?.items) {
    return [];
  }

  const items: NewsItem[] = [];
  for (const item of payload.items) {
    const sourceUrl = (item.originallink || item.link || "").trim();
    const title = stripHtml(item.title ?? "");
    if (!sourceUrl || !title) {
      continue;
    }
    items.push({
      id: newsIdFromUrl(sourceUrl),
      category: query.category,
      title,
      summary: summarizeNewsText(item.description ?? "", title),
      sourceName: guessSourceName(sourceUrl, "네이버 뉴스"),
      sourceUrl,
      imageUrl: null,
      imageFallback: query.imageFallback,
      publishedAt: item.pubDate ? new Date(item.pubDate).toISOString() : null,
    });
    if (items.length >= query.take) {
      break;
    }
  }
  return items;
}

async function loadGNewsQuery(query: NewsQuery): Promise<NewsItem[]> {
  const apiKey = process.env.GNEWS_API_KEY?.trim();
  if (!apiKey) {
    return [];
  }
  const url = `https://gnews.io/api/v4/search?q=${encodeURIComponent(query.query)}&lang=ko&country=kr&max=${query.take + 1}&apikey=${apiKey}`;
  const payload = await fetchJson<{
    articles?: Array<{
      title?: string;
      description?: string;
      content?: string;
      url?: string;
      image?: string;
      publishedAt?: string;
      source?: { name?: string };
    }>;
  }>(url);
  if (!payload?.articles) {
    return [];
  }

  const items: NewsItem[] = [];
  for (const article of payload.articles) {
    const sourceUrl = (article.url ?? "").trim();
    const title = stripHtml(article.title ?? "");
    if (!sourceUrl || !title) {
      continue;
    }
    items.push({
      id: newsIdFromUrl(sourceUrl),
      category: query.category,
      title,
      summary: summarizeNewsText(article.description || article.content || "", title),
      sourceName: article.source?.name?.trim() || guessSourceName(sourceUrl),
      sourceUrl,
      imageUrl: article.image?.startsWith("http") ? article.image : null,
      imageFallback: query.imageFallback,
      publishedAt: article.publishedAt ?? null,
    });
    if (items.length >= query.take) {
      break;
    }
  }
  return items;
}

async function fetchJson<T>(url: string, headers: Record<string, string> = {}): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      next: { revalidate: REVALIDATE_SECONDS },
      headers: {
        Accept: "application/json",
        ...headers,
      },
    });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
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
