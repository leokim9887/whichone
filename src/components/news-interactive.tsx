"use client";

import { Check, ExternalLink, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { useProfile } from "@/components/profile-provider";
import {
  addNewsComment,
  castNewsVote,
  countNewsVotes,
  useNewsDebateState,
  writeNewsDebateState,
} from "@/lib/news-debate-storage";
import {
  NEWS_CATEGORY_LABEL,
  NEWS_VOTE_OPTIONS,
  type NewsItem,
  type NewsVoteOptionId,
} from "@/lib/news/types";
import { LIMITS } from "@/lib/limits";
import { messageForCode } from "@/lib/messages";
import { toPercentages } from "@/lib/percentages";
import { validateComment } from "@/lib/validation";

export function NewsInteractive({ item, sampleMode }: { item: NewsItem; sampleMode: boolean }) {
  const debate = useNewsDebateState();
  const { ensureProfile, profile, openSetup } = useProfile();
  const [draft, setDraft] = useState<NewsVoteOptionId | null>(debate.votes[item.id] ?? null);
  const [saving, setSaving] = useState(false);
  const [commentBody, setCommentBody] = useState("");
  const [commentError, setCommentError] = useState<string | null>(null);
  const voted = Boolean(debate.votes[item.id]);
  const myOption = debate.votes[item.id] ?? null;
  const comments = debate.comments[item.id] ?? [];
  const selected = voted ? myOption : draft;

  const summary = useMemo(() => {
    const tallies = countNewsVotes(debate, item.id);
    const counts = NEWS_VOTE_OPTIONS.map((option) => tallies[option.id]);
    const total = counts.reduce((sum, value) => sum + value, 0);
    const percentages = toPercentages(counts);
    return NEWS_VOTE_OPTIONS.map((option, index) => ({
      ...option,
      voteCount: counts[index],
      percentage: percentages[index],
      isMine: myOption === option.id,
      isLeader: total > 0 && counts[index] === Math.max(...counts),
    }));
  }, [debate, item.id, myOption]);

  async function vote() {
    if (!selected || saving) {
      return;
    }
    const ready = await ensureProfile();
    if (!ready) {
      openSetup();
      return;
    }
    setSaving(true);
    writeNewsDebateState(castNewsVote(debate, item.id, selected));
    setSaving(false);
  }

  async function saveComment() {
    const validated = validateComment(commentBody);
    if (!validated.ok) {
      setCommentError(validated.message);
      return;
    }
    if (!voted) {
      setCommentError("먼저 투표한 뒤 의견을 남겨 주세요.");
      return;
    }
    const ready = await ensureProfile();
    if (!ready) {
      openSetup();
      setCommentError(messageForCode("profile_required"));
      return;
    }
    const nickname = profile?.nickname ?? "나";
    writeNewsDebateState(addNewsComment(debate, item.id, validated.value.body, nickname));
    setCommentBody("");
    setCommentError(null);
  }

  return (
    <div className="space-y-6">
      <header className="surface-panel overflow-hidden">
        <div className="relative aspect-[2/1] bg-background sm:aspect-[21/9]">
          {/* eslint-disable-next-line @next/next/no-img-element -- remote publisher images */}
          <img
            src={item.imageUrl ?? item.imageFallback}
            alt=""
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="space-y-3 p-5 sm:p-6">
          <p className="text-sm font-semibold text-[#9a5b12]">{NEWS_CATEGORY_LABEL[item.category]}</p>
          <h1 className="text-2xl font-bold leading-snug tracking-tight break-keep sm:text-3xl">{item.title}</h1>
          <p className="leading-7 text-muted break-keep">{item.summary}</p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <p className="text-sm text-muted">출처 {item.sourceName}</p>
            <a
              href={item.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line px-3 text-sm font-semibold"
            >
              원문 보기
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
          {sampleMode ? (
            <p className="rounded-2xl border border-[#f0d7a8] bg-[#fff8ee] px-4 py-3 text-sm text-[#9a5b12]">
              현재는 샘플 기사입니다. `.env.local`에 네이버 또는 GNews API 키를 넣으면 실제 뉴스로 바뀝니다.
            </p>
          ) : null}
          <p className="text-xs text-muted">
            뉴스 투표·댓글은 이 브라우저에 저장됩니다. 원문 저작권은 각 언론사에 있습니다.
          </p>
        </div>
      </header>

      {!voted ? (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">당신의 의견은?</h2>
          <div className="space-y-3">
            {NEWS_VOTE_OPTIONS.map((option) => {
              const active = selected === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDraft(option.id)}
                  className={`pressable flex min-h-14 w-full items-center justify-between rounded-3xl border px-4 py-3 text-left text-base font-semibold ${
                    active
                      ? "border-[#d97706] bg-[#fff1df] text-[#9a5b12]"
                      : "border-line bg-card"
                  }`}
                >
                  <span>{option.label}</span>
                  {active ? <Check className="h-5 w-5" aria-hidden="true" /> : null}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => void vote()}
            disabled={!selected || saving}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#d97706] px-5 text-sm font-semibold text-white disabled:opacity-60 sm:w-auto"
          >
            {saving ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            {saving ? "저장 중" : "투표하기"}
          </button>
        </section>
      ) : (
        <section className="surface-panel space-y-4 p-4 sm:p-5">
          <h2 className="text-lg font-bold">투표 결과</h2>
          <ul className="space-y-3">
            {summary.map((option) => (
              <li key={option.id}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold">
                    {option.label}
                    {option.isMine ? <span className="ml-2 text-[#d97706]">내 선택</span> : null}
                  </span>
                  <span className="text-muted">
                    {option.voteCount}표 · {option.percentage}%
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-[#fff1df]">
                  <div
                    className={`h-full rounded-full ${option.isMine ? "bg-[#d97706]" : "bg-foreground/70"}`}
                    style={{ width: `${option.percentage}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => {
              setDraft(myOption);
              writeNewsDebateState({
                ...debate,
                votes: Object.fromEntries(Object.entries(debate.votes).filter(([key]) => key !== item.id)),
              });
            }}
            className="pressable inline-flex min-h-11 items-center rounded-2xl border border-line px-4 text-sm font-semibold"
          >
            다시 투표하기
          </button>
        </section>
      )}

      {voted ? (
        <section className="space-y-4 rounded-[1.75rem] border border-line bg-card p-4 sm:p-5">
          <div>
            <h2 className="text-lg font-bold">토론</h2>
            <p className="mt-1 text-sm text-muted">이 기사에 대한 생각을 남겨 보세요. 최대 {LIMITS.comment}자.</p>
          </div>
          <form
            className="space-y-2"
            onSubmit={(event) => {
              event.preventDefault();
              void saveComment();
            }}
          >
            <textarea
              value={commentBody}
              onChange={(event) => setCommentBody(event.target.value)}
              maxLength={LIMITS.comment}
              rows={4}
              placeholder="찬성/반대 이유를 짧게 적어 주세요."
              className="w-full rounded-2xl border border-line bg-background px-3.5 py-3 text-base outline-none focus:border-accent"
            />
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-muted">
                {commentBody.length}/{LIMITS.comment}
              </p>
              <button
                type="submit"
                className="inline-flex min-h-11 items-center rounded-2xl bg-foreground px-4 text-sm font-semibold text-card"
              >
                등록
              </button>
            </div>
            {commentError ? <p className="text-sm text-danger">{commentError}</p> : null}
          </form>
          <ul className="divide-y divide-line">
            {comments.length === 0 ? (
              <li className="py-4 text-sm text-muted">아직 댓글이 없습니다.</li>
            ) : (
              comments.map((comment) => (
                <li key={comment.id} className="py-4">
                  <p className="text-sm font-semibold">
                    {comment.nickname}
                    <span className="ml-2 font-normal text-muted">
                      {NEWS_VOTE_OPTIONS.find((option) => option.id === comment.optionId)?.label}
                    </span>
                  </p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-6">{comment.body}</p>
                </li>
              ))
            )}
          </ul>
        </section>
      ) : (
        <p className="rounded-[1.75rem] border border-dashed border-line bg-card/60 px-4 py-5 text-sm text-muted">
          투표한 뒤에 결과와 토론을 볼 수 있습니다.
        </p>
      )}

      <Link href="/?focus=news" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent">
        ← 주제별 뉴스로 돌아가기
      </Link>
    </div>
  );
}
