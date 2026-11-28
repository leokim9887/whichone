import { NEWS_CATEGORY_IMAGE, type NewsCategory } from "@/lib/news/types";

export type NewsQuery = {
  category: NewsCategory;
  query: string;
  take: number;
  imageFallback: string;
};

export const NEWS_QUERIES: NewsQuery[] = [
  { category: "affairs", query: "시사 논란", take: 4, imageFallback: NEWS_CATEGORY_IMAGE.affairs },
  { category: "economy", query: "경제 정책", take: 4, imageFallback: NEWS_CATEGORY_IMAGE.economy },
  { category: "sports", query: "스포츠 논란", take: 3, imageFallback: NEWS_CATEGORY_IMAGE.sports },
  { category: "daily", query: "사회 생활", take: 3, imageFallback: NEWS_CATEGORY_IMAGE.daily },
  {
    category: "entertainment",
    query: "연예 이슈",
    take: 3,
    imageFallback: NEWS_CATEGORY_IMAGE.entertainment,
  },
];

export function isNaverNewsConfigured(): boolean {
  return Boolean(process.env.NAVER_CLIENT_ID?.trim() && process.env.NAVER_CLIENT_SECRET?.trim());
}

export function isGNewsConfigured(): boolean {
  return Boolean(process.env.GNEWS_API_KEY?.trim());
}

export function isNewsApiConfigured(): boolean {
  return isNaverNewsConfigured() || isGNewsConfigured();
}
