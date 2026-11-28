"use client";

import { ExternalLink } from "lucide-react";
import { useMemo, useState } from "react";

import {
  NEWS_CATEGORIES,
  NEWS_CATEGORY_LABEL,
  type NewsCategory,
  type NewsItem,
} from "@/lib/news/types";

type Filter = "all" | NewsCategory;

export function NewsDigest({ items, dateLabel }: { items: NewsItem[]; dateLabel: string }) {
  const [filter, setFilter] = useState<Filter>("all");
  const filtered = useMemo(
    () => (filter === "all" ? items : items.filter((item) => item.category === filter)),
    [filter, items],
  );

  if (items.length === 0) {
    return null;
  }

  return (
    <section className="space-y-4" aria-label="오늘의 쟁점 뉴스">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">오늘의 쟁점 뉴스</h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            {dateLabel} 기준 · 요약과 출처만 보여 드립니다. 원문은 언론사 사이트에서 확인해 주세요.
          </p>
        </div>
      </div>

      <div className="-mx-4 px-4 sm:mx-0 sm:px-0">
        <div className="chip-scroll">
          <FilterChip active={filter === "all"} label="전체" onClick={() => setFilter("all")} />
          {NEWS_CATEGORIES.map((category) => (
            <FilterChip
              key={category}
              active={filter === category}
              label={NEWS_CATEGORY_LABEL[category]}
              onClick={() => setFilter(category)}
            />
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[1.75rem] border border-dashed border-line bg-card/80 px-5 py-8">
          <p className="text-sm leading-6 text-muted">이 분야의 뉴스가 아직 없습니다.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((item, index) => (
            <article
              key={item.id}
              className="rise-in hover-lift overflow-hidden rounded-[1.5rem] border border-line bg-card shadow-[0_1px_0_rgba(28,25,23,0.03)]"
              style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-background">
                {/* eslint-disable-next-line @next/next/no-img-element -- remote news thumbnails vary by publisher */}
                <img
                  src={item.imageUrl ?? item.imageFallback}
                  alt=""
                  className="h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={(event) => {
                    const target = event.currentTarget;
                    if (target.src.endsWith(item.imageFallback)) {
                      return;
                    }
                    target.src = item.imageFallback;
                  }}
                />
                <span className="absolute top-3 left-3 rounded-full bg-foreground/80 px-2.5 py-1 text-xs font-semibold text-card">
                  {NEWS_CATEGORY_LABEL[item.category]}
                </span>
              </div>
              <div className="space-y-3 p-4 sm:p-5">
                <h3 className="text-base font-bold leading-7 break-keep sm:text-lg">{item.title}</h3>
                <p className="text-sm leading-6 text-muted break-keep">{item.summary}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <p className="text-xs text-muted">
                    출처 {item.sourceName}
                    {item.publishedAt ? ` · ${formatNewsTime(item.publishedAt)}` : ""}
                  </p>
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pressable inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-background px-3 text-sm font-semibold text-accent hover:border-accent/40"
                  >
                    원문 보기
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function FilterChip({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold transition duration-300 hover:-translate-y-0.5 ${
        active
          ? "bg-foreground text-card shadow-[0_8px_18px_rgba(28,25,23,0.16)]"
          : "border border-line bg-card text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function formatNewsTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ko-KR", {
      timeZone: "Asia/Seoul",
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}
