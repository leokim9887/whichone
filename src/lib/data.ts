import "server-only";

import { cache } from "react";
import { connection } from "next/server";

import { pickDailyQuestions, koreaDateKey } from "@/lib/daily";
import { isSupabaseConfigured } from "@/lib/env";
import { loadNewsDigest } from "@/lib/news/load";
import type { NewsDigestResult, NewsItem } from "@/lib/news/types";
import {
  emptyParticipation,
  parseActionResult,
  parseAdminDashboard,
  parseIdList,
  parseMyCommentsResult,
  parseMyQuestionsResult,
  parseParticipation,
  parsePublicComments,
  parseQuestionList,
  parseQuestionState,
  type AdminDashboard,
} from "@/lib/parsers";
import { relatedQuestions } from "@/lib/catalog";
import { getSeedQuestions } from "@/lib/seed-questions";
import { createPublicSupabase, createServerSupabase } from "@/lib/supabase/server";
import type {
  DataMode,
  MyCommentItem,
  MyQuestionItem,
  Participation,
  PublicComment,
  Question,
} from "@/lib/types";
import { isUuid } from "@/lib/uuid";

export type HomeData = {
  mode: DataMode;
  error: string | null;
  dateKey: string;
  questions: Question[];
  today: Question[];
  votedIds: string[];
  news: NewsItem[];
  newsToday: NewsItem[];
  newsSource: NewsDigestResult["source"];
  newsConfigured: boolean;
};

export type QuestionData =
  | { state: "missing" }
  | { state: "unpublished"; mode: DataMode }
  | { state: "unavailable"; mode: DataMode }
  | {
      state: "ok";
      mode: DataMode;
      question: Question;
      participation: Participation;
      comments: PublicComment[];
      participationError: string | null;
    };

const fetchPublishedQuestion = cache(async (id: string) => {
  const supabase = createPublicSupabase();
  return supabase.rpc("get_published_question", { p_question_id: id });
});

async function loadLiveQuestions(): Promise<Question[]> {
  const supabase = createPublicSupabase();
  const { data, error } = await supabase.rpc("list_published_questions");
  if (error) {
    throw new Error("list failed");
  }
  return parseQuestionList(data);
}

async function loadVotedIds(): Promise<string[]> {
  try {
    const supabase = await createServerSupabase();
    const { data, error } = await supabase.rpc("my_voted_question_ids");
    if (error) {
      return [];
    }
    return parseIdList(data);
  } catch {
    return [];
  }
}

export async function loadHome(): Promise<HomeData> {
  await connection();
  const dateKey = koreaDateKey(new Date());
  if (!isSupabaseConfigured()) {
    const questions = getSeedQuestions();
    const news = await loadNewsDigest();
    return {
      mode: "demo",
      error: null,
      dateKey,
      questions,
      today: pickDailyQuestions(questions, dateKey),
      votedIds: [],
      news: news.items,
      newsToday: news.today,
      newsSource: news.source,
      newsConfigured: news.configured,
    };
  }

  try {
    const [questions, votedIds, news] = await Promise.all([
      loadLiveQuestions(),
      loadVotedIds(),
      loadNewsDigest(),
    ]);
    return {
      mode: "live",
      error: null,
      dateKey,
      questions,
      today: pickDailyQuestions(questions, dateKey),
      votedIds,
      news: news.items,
      newsToday: news.today,
      newsSource: news.source,
      newsConfigured: news.configured,
    };
  } catch {
    return {
      mode: "live",
      error: "질문을 불러오지 못했습니다. 연결을 확인한 뒤 다시 시도해 주세요.",
      dateKey,
      questions: [],
      today: [],
      votedIds: [],
      news: [],
      newsToday: [],
      newsSource: "sample",
      newsConfigured: false,
    };
  }
}

export async function loadQuestion(id: string): Promise<QuestionData> {
  const mode: DataMode = isSupabaseConfigured() ? "live" : "demo";
  if (!isUuid(id)) {
    return { state: "missing" };
  }

  if (mode === "demo") {
    const questions = getSeedQuestions();
    const question = questions.find((item) => item.id === id);
    if (!question) {
      return { state: "missing" };
    }
    return {
      state: "ok",
      mode,
      question,
      participation: emptyParticipation(0),
      comments: [],
      participationError: null,
    };
  }

  try {
    const [published, mine] = await Promise.all([fetchPublishedQuestion(id), loadMyParticipation(id)]);
    if (published.error) {
      return { state: "unavailable", mode };
    }
    const parsed = parseQuestionState(published.data);
    if (parsed.state === "missing") {
      return { state: "missing" };
    }
    if (parsed.state === "unpublished") {
      return { state: "unpublished", mode };
    }

    const participantCount = mine.participationError
      ? parsed.question.participantCount
      : mine.participation.participantCount;

    return {
      state: "ok",
      mode,
      question: { ...parsed.question, participantCount },
      participation: { ...mine.participation, participantCount },
      comments: mine.participation.voted ? mine.comments : [],
      participationError: mine.participationError,
    };
  } catch {
    return { state: "unavailable", mode };
  }
}

async function loadMyParticipation(id: string): Promise<{
  participation: Participation;
  comments: PublicComment[];
  participationError: string | null;
}> {
  try {
    const authed = await createServerSupabase();
    const [participationResult, commentResult] = await Promise.all([
      authed.rpc("get_my_participation", { p_question_id: id }),
      authed.rpc("list_visible_comments", { p_question_id: id }),
    ]);
    if (participationResult.error) {
      return {
        participation: emptyParticipation(0),
        comments: [],
        participationError: "내 참여 기록을 확인하지 못했습니다. 투표는 다시 시도할 수 있습니다.",
      };
    }
    return {
      participation: parseParticipation(participationResult.data),
      comments: commentResult.error ? [] : parsePublicComments(commentResult.data),
      participationError: null,
    };
  } catch {
    return {
      participation: emptyParticipation(0),
      comments: [],
      participationError: "내 참여 기록을 확인하지 못했습니다. 투표는 다시 시도할 수 있습니다.",
    };
  }
}

export async function loadRelated(question: Question): Promise<Question[]> {
  if (!isSupabaseConfigured()) {
    return relatedQuestions(getSeedQuestions(), question);
  }
  try {
    return relatedQuestions(await loadLiveQuestions(), question);
  } catch {
    return [];
  }
}

export type AdminData =
  | { state: "unconfigured" }
  | { state: "signed_out" }
  | { state: "anonymous" }
  | { state: "forbidden" }
  | { state: "unavailable" }
  | { state: "ready"; dashboard: AdminDashboard };

export async function loadAdmin(): Promise<AdminData> {
  if (!isSupabaseConfigured()) {
    return { state: "unconfigured" };
  }

  try {
    const supabase = await createServerSupabase();
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) {
      return { state: "signed_out" };
    }
    if (user.is_anonymous) {
      return { state: "anonymous" };
    }

    const dashboard = await supabase.rpc("admin_dashboard");
    if (dashboard.error) {
      return { state: "unavailable" };
    }
    const result = parseActionResult(dashboard.data);
    if (!result.ok) {
      return { state: result.code === "forbidden" ? "forbidden" : "unavailable" };
    }
    return { state: "ready", dashboard: parseAdminDashboard(dashboard.data) };
  } catch {
    return { state: "unavailable" };
  }
}

export async function loadMyQuestions(): Promise<{
  mode: DataMode;
  items: MyQuestionItem[];
  error: string | null;
}> {
  await connection();
  if (!isSupabaseConfigured()) {
    return { mode: "demo", items: [], error: null };
  }
  try {
    const supabase = await createServerSupabase();
    const existing = await supabase.auth.getUser();
    if (existing.error || !existing.data.user) {
      // 새 익명 계정을 만들면 방금 작성한 질문이 다른 사용자로 보여 빈 목록이 됩니다.
      return { mode: "live", items: [], error: null };
    }
    const { data, error } = await supabase.rpc("list_my_questions");
    if (error) {
      return { mode: "live", items: [], error: "내 질문을 불러오지 못했습니다." };
    }
    return { mode: "live", items: parseMyQuestionsResult(data), error: null };
  } catch {
    return { mode: "live", items: [], error: "내 질문을 불러오지 못했습니다." };
  }
}

export async function loadMyComments(): Promise<{
  mode: DataMode;
  items: MyCommentItem[];
  error: string | null;
}> {
  await connection();
  if (!isSupabaseConfigured()) {
    return { mode: "demo", items: [], error: null };
  }
  try {
    const supabase = await createServerSupabase();
    const existing = await supabase.auth.getUser();
    if (existing.error || !existing.data.user) {
      return { mode: "live", items: [], error: null };
    }
    const { data, error } = await supabase.rpc("list_my_comments");
    if (error) {
      return { mode: "live", items: [], error: "내가 쓴 댓글을 불러오지 못했습니다." };
    }
    return { mode: "live", items: parseMyCommentsResult(data), error: null };
  } catch {
    return { mode: "live", items: [], error: "내가 쓴 댓글을 불러오지 못했습니다." };
  }
}

export async function loadQuestionMetadata(id: string): Promise<{ title: string; description: string } | null> {
  if (!isUuid(id)) {
    return null;
  }
  if (!isSupabaseConfigured()) {
    const question = getSeedQuestions().find((item) => item.id === id);
    if (!question) {
      return null;
    }
    return {
      title: question.title,
      description: question.description ?? "다른 사람들은 어떻게 생각할까?",
    };
  }

  try {
    const { data, error } = await fetchPublishedQuestion(id);
    if (error) {
      return null;
    }
    const parsed = parseQuestionState(data);
    if (parsed.state !== "ok") {
      return null;
    }
    return {
      title: parsed.question.title,
      description: parsed.question.description ?? "다른 사람들은 어떻게 생각할까?",
    };
  } catch {
    return null;
  }
}
