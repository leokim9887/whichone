"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

const AUTO_MS = 5000;

export type SpotlightSlide = {
  id: string;
  title: string;
  category: string;
  countLabel: string;
  href: string;
};

export function SpotlightCarousel({
  slides,
  dateLabel,
  badge,
  ctaLabel,
  emptyLabel,
  tone = "accent",
}: {
  slides: SpotlightSlide[];
  dateLabel: string;
  badge: string;
  ctaLabel: string;
  emptyLabel: string;
  tone?: "accent" | "warm";
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const startX = useRef<number | null>(null);
  const safeIndex = slides.length === 0 ? 0 : index % slides.length;

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  function go(next: number) {
    if (slides.length === 0) {
      return;
    }
    setIndex((next + slides.length) % slides.length);
  }

  if (slides.length === 0) {
    return (
      <section className="surface-panel flex min-h-64 flex-col justify-between p-4 sm:min-h-72 sm:p-6">
        <span
          className={`inline-flex w-fit rounded-full px-3 py-1 text-sm font-semibold ${
            tone === "warm" ? "bg-[#fff1df] text-[#9a5b12]" : "bg-accent-soft text-accent-strong"
          }`}
        >
          {badge}
        </span>
        <p className="mt-6 text-sm leading-6 text-muted">{emptyLabel}</p>
      </section>
    );
  }

  const slide = slides[safeIndex];
  const badgeClass =
    tone === "warm" ? "bg-[#fff1df] text-[#9a5b12]" : "bg-accent-soft text-accent-strong";
  const progressClass = tone === "warm" ? "bg-[#d97706]" : "bg-accent";

  return (
    <section
      aria-roledescription="캐러셀"
      aria-label={badge}
      className="surface-panel relative flex h-full min-h-64 flex-col overflow-hidden p-4 sm:min-h-72 sm:p-6"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setPaused(false);
        }
      }}
      onPointerDown={(event) => {
        if (event.pointerType === "mouse" && event.button !== 0) {
          return;
        }
        startX.current = event.clientX;
      }}
      onPointerUp={(event) => {
        if (startX.current === null) {
          return;
        }
        const delta = event.clientX - startX.current;
        startX.current = null;
        if (delta > 48) {
          go(safeIndex - 1);
        } else if (delta < -48) {
          go(safeIndex + 1);
        }
      }}
      onPointerCancel={() => {
        startX.current = null;
      }}
    >
      <div
        className={`pointer-events-none absolute -right-8 top-0 h-28 w-28 rounded-full blur-3xl ${
          tone === "warm" ? "bg-[#f59e0b]/15" : "bg-accent/10"
        }`}
        aria-hidden="true"
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className={`rounded-full px-3 py-1 font-semibold ${badgeClass}`}>{badge}</span>
          <span className="text-muted">{dateLabel}</span>
          <span className="text-muted">{slide.category}</span>
        </div>
        {slides.length > 1 ? (
          <div className="flex shrink-0 gap-1">
            <CarouselButton label="이전" onClick={() => go(safeIndex - 1)}>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </CarouselButton>
            <CarouselButton label="다음" onClick={() => go(safeIndex + 1)}>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </CarouselButton>
          </div>
        ) : null}
      </div>
      <div key={slide.id} className="slide-in relative flex-1">
        <h2 className="mt-4 text-lg font-bold leading-snug break-keep sm:text-2xl">{slide.title}</h2>
        <p className="mt-3 text-sm text-muted">{slide.countLabel}</p>
      </div>
      <Link
        href={slide.href}
        className={`mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-2xl px-4 text-sm font-semibold text-white sm:w-auto ${
          tone === "warm"
            ? "bg-[#d97706] shadow-[0_10px_24px_rgba(217,119,6,0.22)]"
            : "btn-primary"
        }`}
      >
        {ctaLabel}
      </Link>
      {slides.length > 1 ? (
        <div className="mt-5 flex items-center gap-3">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-line">
            <div
              key={safeIndex}
              className={`today-progress h-full rounded-full ${progressClass}`}
              style={{ animationDuration: `${AUTO_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
              onAnimationEnd={() => {
                if (!pausedRef.current && !document.hidden) {
                  go(safeIndex + 1);
                }
              }}
            />
          </div>
          <div className="flex gap-1.5" role="tablist" aria-label={`${badge} 목록`}>
            {slides.map((item, itemIndex) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={itemIndex === safeIndex}
                aria-label={item.category}
                onClick={() => go(itemIndex)}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  itemIndex === safeIndex ? "w-6 bg-foreground" : "w-2.5 bg-line hover:bg-muted"
                }`}
              />
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function CarouselButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="pressable inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-background hover:border-foreground/30"
    >
      {children}
    </button>
  );
}
