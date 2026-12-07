// 작성일시: 2026-12-07 17:46 (KST)
// 출제자 영역의 서버 함수(actions.ts)와 AI 초안 라우트(/api/ai-draft)가 함께 쓰는 서버 전용 도우미.
import "server-only";
import type { createClient } from "@/lib/supabase/server";
import type { SetterQuestion } from "./types";

export type Supabase = Awaited<ReturnType<typeof createClient>>;

// DB 함수가 낸 오류를 화면의 「막힘: …」 안내로 바꾼다(2.4절).
export function blocked(message: string | undefined): string {
  const m = message ?? "처리하지 못함";
  return m.startsWith("막힘") ? m : `막힘: ${m}`;
}

export function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

// 문항 목록은 qz_setter_questions로만 읽는다. 그 대회의 출제자가 아니면 0행이다.
export async function loadQuestions(supabase: Supabase, contestId: string): Promise<SetterQuestion[]> {
  const { data } = await supabase.rpc("qz_setter_questions", { p_contest_id: contestId });
  return ((data ?? []) as SetterQuestion[]).map((q) => ({
    id: q.id,
    body: q.body,
    choices: q.choices,
    correct_choice: q.correct_choice,
    approved: q.approved,
    criterion: q.criterion,
    evidence: q.evidence,
    evidence_source: q.evidence_source,
  }));
}
