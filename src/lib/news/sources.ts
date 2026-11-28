import type { NewsCategory } from "@/lib/news/types";

const LOCALE = "hl=ko&gl=KR&ceid=KR:ko";

export type NewsFeed = {
  category: NewsCategory;
  url: string;
  imageFallback: string;
  take: number;
};

export const NEWS_FEEDS: NewsFeed[] = [
  {
    category: "affairs",
    url: `https://news.google.com/rss/headlines/section/topic/NATION?${LOCALE}`,
    imageFallback: "/categories/values.jpg",
    take: 3,
  },
  {
    category: "economy",
    url: `https://news.google.com/rss/headlines/section/topic/BUSINESS?${LOCALE}`,
    imageFallback: "/categories/money.jpg",
    take: 3,
  },
  {
    category: "sports",
    url: `https://news.google.com/rss/headlines/section/topic/SPORTS?${LOCALE}`,
    imageFallback: "/categories/sports.jpg",
    take: 2,
  },
  {
    category: "daily",
    url: `https://news.google.com/rss/headlines/section/topic/HEALTH?${LOCALE}`,
    imageFallback: "/categories/daily.jpg",
    take: 2,
  },
  {
    category: "entertainment",
    url: `https://news.google.com/rss/headlines/section/topic/ENTERTAINMENT?${LOCALE}`,
    imageFallback: "/categories/love-hands.jpg",
    take: 2,
  },
  {
    category: "affairs",
    url: `https://news.google.com/rss/search?q=${encodeURIComponent("논란 when:1d")}&${LOCALE}`,
    imageFallback: "/categories/values.jpg",
    take: 2,
  },
  {
    category: "economy",
    url: `https://news.google.com/rss/search?q=${encodeURIComponent("경제 찬반 when:1d")}&${LOCALE}`,
    imageFallback: "/categories/money.jpg",
    take: 1,
  },
];
