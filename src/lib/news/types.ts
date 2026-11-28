export const NEWS_CATEGORIES = [
  "affairs",
  "economy",
  "sports",
  "daily",
  "entertainment",
] as const;

export type NewsCategory = (typeof NEWS_CATEGORIES)[number];

export const NEWS_CATEGORY_LABEL: Record<NewsCategory, string> = {
  affairs: "시사",
  economy: "경제",
  sports: "스포츠",
  daily: "일상",
  entertainment: "연예",
};

export type NewsItem = {
  id: string;
  category: NewsCategory;
  title: string;
  summary: string;
  sourceName: string;
  sourceUrl: string;
  imageUrl: string | null;
  imageFallback: string;
  publishedAt: string | null;
};
