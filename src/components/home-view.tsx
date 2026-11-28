import Link from "next/link";

import { ContentPolicyNotice } from "@/components/content-policy-notice";
import { HomeBrowser } from "@/components/home-browser";
import { NewsBrowser } from "@/components/news-browser";
import { SpotlightCarousel } from "@/components/spotlight-carousel";
import { SuggestCta } from "@/components/suggest-cta";
import { categoryLabel, type CategoryFilter } from "@/lib/categories";
import { formatKoreanDate } from "@/lib/daily";
import { formatParticipantCount } from "@/lib/format";
import type { HomeData } from "@/lib/data";
import { NEWS_CATEGORY_LABEL } from "@/lib/news/types";

export function HomeView({
  data,
  category,
  query,
}: {
  data: HomeData;
  category: CategoryFilter;
  query: string;
}) {
  const dateLabel = formatKoreanDate(data.dateKey);

  return (
    <div className="space-y-8 sm:space-y-11">
      {data.mode === "demo" ? <DemoNotice /> : null}

      <section className="rise-in relative max-w-2xl overflow-hidden rounded-[1.75rem] border border-line/80 bg-card/70 px-5 py-6 shadow-[0_12px_40px_rgba(28,25,23,0.04)] sm:px-8 sm:py-8">
        <div
          className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-accent/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-16 left-10 h-36 w-36 rounded-full bg-[#f59e0b]/10 blur-3xl"
          aria-hidden="true"
        />
        <p className="relative text-sm font-semibold text-accent">사람들의 선택으로 완성되는 질문</p>
        <h1 className="relative mt-2 text-[1.75rem] font-bold tracking-tight text-foreground leading-tight sm:text-5xl sm:leading-tight">
          다른 사람들은
          <br className="hidden sm:block" /> 어떻게 생각할까?
        </h1>
        <p className="relative mt-3 max-w-xl text-sm leading-7 text-muted sm:mt-4 sm:text-base">
          가벼운 질문과 오늘의 뉴스에 내 선택을 남기고, 다른 사람의 이유도 확인해 보세요.
        </p>
      </section>

      <div className="rise-in" style={{ animationDelay: "80ms" }}>
        <ContentPolicyNotice />
      </div>

      {data.error ? (
        <div
          className="rise-in rounded-[1.75rem] border border-danger/20 bg-card px-5 py-4 text-sm leading-6 text-danger"
          role="alert"
        >
          <p>{data.error}</p>
          <Link href="/" className="mt-2 inline-flex min-h-11 items-center font-semibold">
            다시 시도
          </Link>
        </div>
      ) : null}

      <section className="rise-in space-y-3" style={{ animationDelay: "120ms" }}>
        <div>
          <h2 className="text-xl font-bold tracking-tight">오늘의 픽</h2>
          <p className="mt-1 text-sm text-muted">왼쪽은 질문, 오른쪽은 뉴스입니다. 각각 골라 참여해 보세요.</p>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <SpotlightCarousel
            badge="오늘의 질문"
            dateLabel={dateLabel}
            ctaLabel="선택하러 가기"
            emptyLabel="오늘 추천할 질문이 아직 없습니다."
            tone="accent"
            slides={data.today.map((question) => ({
              id: question.id,
              title: question.title,
              category: categoryLabel(question.category),
              countLabel:
                data.mode === "demo"
                  ? "데모에서는 공유 집계를 보여 주지 않습니다"
                  : formatParticipantCount(question.participantCount),
              href: `/questions/${question.id}`,
            }))}
          />
          <SpotlightCarousel
            badge="오늘의 뉴스"
            dateLabel={dateLabel}
            ctaLabel="토론하러 가기"
            emptyLabel="지금 불러온 뉴스가 없습니다. API 키를 확인해 주세요."
            tone="warm"
            slides={data.newsToday.map((item) => ({
              id: item.id,
              title: item.title,
              category: NEWS_CATEGORY_LABEL[item.category],
              countLabel: `출처 ${item.sourceName} · 투표·토론 가능`,
              href: `/news/${item.id}`,
            }))}
          />
        </div>
      </section>

      {!data.error && data.questions.length === 0 ? (
        <EmptyCopy
          title="아직 공개된 질문이 없습니다"
          body="데이터베이스에 시드 질문을 넣거나, 직접 질문을 올려 보세요. 프로필을 설정한 뒤에는 바로 공개됩니다."
        />
      ) : null}

      {!data.error && data.questions.length > 0 ? (
        <div className="rise-in" style={{ animationDelay: "160ms" }}>
          <HomeBrowser
            questions={data.questions}
            votedIds={data.votedIds}
            mode={data.mode}
            initialCategory={category}
            initialQuery={query}
          />
        </div>
      ) : null}

      {data.news.length > 0 ? (
        <div id="news-room" className="rise-in scroll-mt-24" style={{ animationDelay: "180ms" }}>
          <NewsBrowser items={data.news} sampleMode={data.newsSource === "sample"} />
        </div>
      ) : null}

      <div className="rise-in" style={{ animationDelay: "200ms" }}>
        <SuggestCta />
      </div>
    </div>
  );
}

function DemoNotice() {
  return (
    <p
      className="rise-in rounded-2xl border border-warn/30 bg-[#fff7ed] px-4 py-3 text-sm leading-6 text-warn"
      role="status"
    >
      로컬 데모 모드입니다. 질문 목록은 예시이고, 투표와 의견은 이 브라우저에만 저장됩니다. 다른 사람과 공유되는 결과가
      아닙니다.
    </p>
  );
}

function EmptyCopy({ title, body }: { title: string; body: string }) {
  return (
    <div className="rise-in rounded-[1.75rem] border border-dashed border-line bg-card/80 px-5 py-8">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
    </div>
  );
}
