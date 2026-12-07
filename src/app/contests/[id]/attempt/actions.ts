// 작성일시: 2026-12-07 18:33 (KST)
"use server";

// 응시 시작, 답 저장, 제출, 화면 이탈 기록(공고 2.2절 3~5번·8번, 2.6.6항, DESIGN 결정 4·5·7·9).
// 누가, 언제 할 수 있는지와 지각·점수는 모두 DB 함수가 서버 시각 now()로 정한다.
// 이 파일은 브라우저가 보낸 시각을 받지 않고, 함수를 부른 뒤 결과를 「제출」·「지각」·「막힘」 글로 바꿀 뿐이다.
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { blocked, str } from "../setter-data";
import type { AttemptResult } from "./types";

/** start-attempt. 성공하면 응시 화면으로 보낸다. 이미 시작한 미제출 응시가 있으면 DB가 그 응시를 돌려준다. */
export async function startAttempt(contestId: string): Promise<AttemptResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("qz_start_attempt", { p_contest_id: str(contestId) });
  if (error) return { ok: false, message: blocked(error.message) };
  redirect(`/contests/${str(contestId)}/attempt`);
}

/** 고른 답을 바로 저장한다(새로 고쳐도 남는다). choice는 섞기 전 번호다. */
export async function saveResponse(attemptId: string, questionId: string, choice: number): Promise<AttemptResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("qz_save_response", {
    p_attempt_id: str(attemptId),
    p_question_id: str(questionId),
    p_choice: Number.isInteger(choice) ? choice : null,
  });
  if (error) return { ok: false, message: blocked(error.message) };
  return { ok: true, message: "" };
}

/** submit-answers. answers = {문항 id: 섞기 전 선택지 번호}. 제한 시간이 지나도 DB가 받아 지각으로 기록한다. */
export async function submitAttempt(attemptId: string, answers: Record<string, number>): Promise<AttemptResult> {
  const clean: Record<string, number> = {};
  for (const [k, v] of Object.entries(answers ?? {})) if (typeof v === "number") clean[str(k)] = v;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("qz_submit_attempt", {
    p_attempt_id: str(attemptId),
    p_answers: clean,
  });
  if (error) return { ok: false, message: blocked(error.message) };

  const r = data as { score: number; is_late: boolean; elapsed: number };
  if (r.is_late) {
    return {
      ok: true,
      message: `지각: 제한 시간 5분이 지난 뒤 냈으므로 지각 제출로 기록함(0점, 걸린 시간 ${r.elapsed}초). 지각 제출은 순위표에 나오지 않음`,
    };
  }
  return { ok: true, message: `제출: 답안을 냈음. 점수 ${r.score}점(맞힌 문항 수), 걸린 시간 ${r.elapsed}초` };
}

/** 응시 화면을 벗어난 1회를 기록하고, 늘어난 횟수를 돌려준다. */
export async function recordLeave(attemptId: string): Promise<{ ok: boolean; count?: number }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("qz_record_leave", { p_attempt_id: str(attemptId) });
  if (error || typeof data !== "number") return { ok: false };
  return { ok: true, count: data };
}
