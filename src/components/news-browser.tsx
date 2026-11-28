"use client";

import { ArrowLeft, ArrowUpRight, ExternalLink } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

import {
  NEWS_CATEGORIES,
  NEWS_CATEGORY_IMAGE,
  NEWS_CATEGORY_LABEL,
  type NewsCategory,
  type NewsItem,
} from "@/lib/news/types";

type Filter = "all" | NewsCategory;

export function NewsBrowser({
  items,
  sampleMode,
}: {
  items: NewsItem[];
  sampleMode: boolean;
}) {
  const [category, setCategory] = useState<Filter>("all");
  const counts = useMemo(() => {
    const tally = new Map<NewsCategory, number>();
    for (const item of items) {
      tally.set(item.category, (tally.get(item.category) ?? 0) + 1);
    }
    return tally;
  }, [items]);
  const filtered = useMemo(
    () => (category === "all" ? items : items.filter((item) => item.category === category)),
    [category, items],
  );
  const browsing = category === "all";

  if (items.length === 0) {
    return null;
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-2 border-l-4 border-[#d97706] pl-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#9a5b12]">NEWS ROOM</p>
          <h2 className="mt-1 text-xl font-bold tracking-tight">주제별 뉴스</h2>
          <p className="mt-1 text-sm text-muted">
            시사·경제 등 의견이 갈리는 기사를 고르고, 투표와 토론에 참여해 보세요.
          </p>
        </div>
        {sampleMode ? (
          <p className="rounded-full border border-[#f0d7a8] bg-[#fff8ee] px-3 py-1 text-xs font-semibold text-[#9a5b12]">
            API 키 설정 전 · 샘플 기사
          </p>
        ) : null}
      </div>

      {browsing ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {NEWS_CATEGORIES.map((item, index) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className="rise-in group relative min-h-36 overflow-hidden rounded-3xl border border-line text-left transition duration-500 hover:-translate-y-1"
              style={{ animationDelay: `${index * 45}ms` }}
            >
              <Image
                src={NEWS_CATEGORY_IMAGE[item]}
                alt=""
                fill
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                className="object-cover transition duration-700 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
              <span className="relative flex h-full min-h-36 flex-col justify-end p-4 text-white">
                <span className="text-xs text-white/80">기사 {counts.get(item) ?? 0}개</span>
                <span className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-xl font-bold">{NEWS_CATEGORY_LABEL[item]}</span>
                  <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                </span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCategory("all")}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-sm font-semibold"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              모든 뉴스 주제
            </button>
            <p className="text-sm font-semibold">
              {NEWS_CATEGORY_LABEL[category]}
              <span className="ml-2 font-normal text-muted">{filtered.length}개</span>
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="hover-lift flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-line bg-card"
              >
                <div className="relative aspect-[16/9] bg-background">
                  {/* eslint-disable-next-line @next/next/no-img-element -- remote publisher images */}
                  <img
                    src={item.imageUrl ?? item.imageFallback}
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(event) => {
                      const target = event.currentTarget;
                      if (!target.src.endsWith(item.imageFallback)) {
                        target.src = item.imageFallback;
                      }
                    }}
                  />
                </div>
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <p className="text-xs font-semibold text-[#9a5b12]">{NEWS_CATEGORY_LABEL[item.category]}</p>
                  <h3 className="text-base font-bold leading-7 break-keep">{item.title}</h3>
                  <p className="text-sm leading-6 text-muted break-keep">{item.summary}</p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
                    <p className="text-xs text-muted">출처 {item.sourceName}</p>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-10 items-center gap-1 rounded-full border border-line px-3 text-sm font-semibold"
                      >
                        원문
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                      <Link
                        href={`/news/${item.id}`}
                        className="inline-flex min-h-10 items-center rounded-full bg-[#d97706] px-3 text-sm font-semibold text-white"
                      >
                        토론하기
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
