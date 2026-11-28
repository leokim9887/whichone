"use client";

import { useSyncExternalStore } from "react";

import type { NewsVoteOptionId } from "@/lib/news/types";

export type NewsDebateComment = {
  id: string;
  body: string;
  optionId: NewsVoteOptionId;
  createdAt: string;
  nickname: string;
};

export type NewsDebateState = {
  votes: Record<string, NewsVoteOptionId>;
  comments: Record<string, NewsDebateComment[]>;
};

const STORAGE_KEY = "whichone.news-debate.v1";
const CHANGE_EVENT = "whichone-news-debate-change";

const EMPTY: NewsDebateState = { votes: {}, comments: {} };

let cachedRaw: string | null | undefined;
let cachedState: NewsDebateState = EMPTY;

function parseRaw(raw: string | null): NewsDebateState {
  if (!raw) {
    return EMPTY;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<NewsDebateState>;
    return {
      votes: parsed.votes && typeof parsed.votes === "object" ? parsed.votes : {},
      comments: parsed.comments && typeof parsed.comments === "object" ? parsed.comments : {},
    };
  } catch {
    return EMPTY;
  }
}

function getClientSnapshot(): NewsDebateState {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw === cachedRaw) {
    return cachedState;
  }
  cachedRaw = raw;
  cachedState = parseRaw(raw);
  return cachedState;
}

function getServerSnapshot(): NewsDebateState {
  return EMPTY;
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

export function useNewsDebateState(): NewsDebateState {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}

export function writeNewsDebateState(next: NewsDebateState) {
  const raw = JSON.stringify(next);
  window.localStorage.setItem(STORAGE_KEY, raw);
  cachedRaw = raw;
  cachedState = next;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function castNewsVote(state: NewsDebateState, newsId: string, optionId: NewsVoteOptionId): NewsDebateState {
  return {
    ...state,
    votes: {
      ...state.votes,
      [newsId]: optionId,
    },
  };
}

export function addNewsComment(
  state: NewsDebateState,
  newsId: string,
  body: string,
  nickname: string,
): NewsDebateState {
  const optionId = state.votes[newsId];
  if (!optionId) {
    return state;
  }
  const comment: NewsDebateComment = {
    id: `nc-${Date.now()}`,
    body,
    optionId,
    createdAt: new Date().toISOString(),
    nickname,
  };
  const current = state.comments[newsId] ?? [];
  return {
    ...state,
    comments: {
      ...state.comments,
      [newsId]: [comment, ...current],
    },
  };
}

export function countNewsVotes(state: NewsDebateState, newsId: string): Record<NewsVoteOptionId, number> {
  const tallies: Record<NewsVoteOptionId, number> = {
    agree: 0,
    disagree: 0,
    unsure: 0,
  };
  const mine = state.votes[newsId];
  if (mine) {
    tallies[mine] += 1;
  }
  return tallies;
}
