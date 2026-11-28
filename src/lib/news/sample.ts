import { newsIdFromUrl } from "@/lib/news/id";
import { NEWS_CATEGORY_IMAGE, type NewsItem } from "@/lib/news/types";

/** API 키가 없을 때 UI 확인용 샘플. 실제 서비스에서는 API 연동 기사를 씁니다. */
export function getSampleNews(): NewsItem[] {
  const samples: Omit<NewsItem, "id" | "imageFallback">[] = [
    {
      category: "affairs",
      title: "새 정책 방향을 두고 찬반 논쟁이 커지고 있다",
      summary: "정책 효과를 둘러싼 해석이 엇갈리며, 시민과 전문가 의견도 나뉘고 있습니다.",
      sourceName: "샘플 보도",
      sourceUrl: "https://news.example.com/affairs-1",
      imageUrl: null,
      publishedAt: new Date().toISOString(),
    },
    {
      category: "economy",
      title: "금리·물가 전망을 놓고 시장 전망이 갈린다",
      summary: "경기 둔화 우려와 회복 기대가 동시에 나오면서 투자·소비 판단이 분분합니다.",
      sourceName: "샘플 보도",
      sourceUrl: "https://news.example.com/economy-1",
      imageUrl: null,
      publishedAt: new Date().toISOString(),
    },
    {
      category: "sports",
      title: "대표팀 선발과 전술을 두고 팬 여론이 분분하다",
      summary: "경기력 평가 기준이 달라 응원과 비판이 동시에 나오는 상황입니다.",
      sourceName: "샘플 보도",
      sourceUrl: "https://news.example.com/sports-1",
      imageUrl: null,
      publishedAt: new Date().toISOString(),
    },
    {
      category: "daily",
      title: "워라밸과 야근 문화, 직장인 시선이 엇갈린다",
      summary: "효율과 성장 중 어디에 무게를 둘지 세대·직군별로 온도 차가 큽니다.",
      sourceName: "샘플 보도",
      sourceUrl: "https://news.example.com/daily-1",
      imageUrl: null,
      publishedAt: new Date().toISOString(),
    },
    {
      category: "entertainment",
      title: "신작 콘텐츠 평가를 두고 호불호가 갈린다",
      summary: "연출·메시지·완성도를 보는 기준이 달라 추천과 비평이 함께 쏟아집니다.",
      sourceName: "샘플 보도",
      sourceUrl: "https://news.example.com/entertainment-1",
      imageUrl: null,
      publishedAt: new Date().toISOString(),
    },
  ];

  return samples.map((item) => ({
    ...item,
    id: newsIdFromUrl(item.sourceUrl),
    imageFallback: NEWS_CATEGORY_IMAGE[item.category],
  }));
}
