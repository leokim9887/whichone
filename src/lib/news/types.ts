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

export const NEWS_CATEGORY_IMAGE: Record<NewsCategory, string> = {
  affairs: "/categories/values.jpg",
  economy: "/categories/money.jpg",
  sports: "/categories/sports.jpg",
  daily: "/categories/daily.jpg",
  entertainment: "/categories/love-hands.jpg",
};

export const NEWS_VOTE_OPTIONS = [
  { id: "agree", label: "동의한다" },
  { id: "disagree", label: "반대한다" },
  { id: "unsure", label: "잘 모르겠다" },
] as const;

export type NewsVoteOptionId = (typeof NEWS_VOTE_OPTIONS)[number]["id"];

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

export type NewsDigestResult = {
  items: NewsItem[];
  today: NewsItem[];
  source: "api" | "sample";
  configured: boolean;
};
