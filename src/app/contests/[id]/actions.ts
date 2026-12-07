// 작성일시: 2026-12-07 16:06 (KST)
"use server";

// 자료 저장, 문항 넣기·고치기, 승인(공고 2.2절 1번·3번, 2.5절 3번, 2.6.4항, 2.6.5항, DESIGN 결정 11).
// 누가, 어느 대회에, 언제 할 수 있는지와 승인 4조건은 모두 DB 함수와 트리거가 서버 시각으로 검사한다(2.4절).
// 이 파일은 그 함수를 부르고 「막힘: …」 안내를 화면에 돌려줄 뿐이다.
// 저장·승인 뒤에는 페이지를 다시 불러오지 않고, 문항 목록만 돌려주어 카드 목록을 다시 그린다.
import { createClient } from "@/lib/supabase/server";
import type { ActionResult, QuestionFields, SetterQuestion } from "./types";

type Supabase = Awaited<ReturnType<typeof createClient>>;

function blocked(message: string | undefined): string {
  const m = message ?? "처리하지 못함";
  return m.startsWith("막힘") ? m : `막힘: ${m}`;
}

// 문항 목록은 qz_setter_questions로만 읽는다. 그 대회의 출제자가 아니면 0행이다.
async function loadQuestions(supabase: Supabase, contestId: string): Promise<SetterQuestion[]> {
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

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

export async function saveSource(contestId: string, sourceText: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("qz_save_source", {
    p_contest_id: str(contestId),
    p_source_text: str(sourceText),
  });
  if (error) return { ok: false, message: blocked(error.message) };
  return { ok: true, message: "저장: 자료를 저장함" };
}

export async function saveQuestion(
  contestId: string,
  editingId: string | null,
  f: QuestionFields,
): Promise<ActionResult> {
  const supabase = await createClient();
  const correct = Number.parseInt(str(f?.correct).trim(), 10);
  const fields = {
    p_body: str(f?.body),
    p_choices: [0, 1, 2, 3].map((i) => str(f?.choices?.[i])),
    p_correct_choice: Number.isInteger(correct) ? correct : null,
    p_criterion: str(f?.criterion),
    p_evidence: str(f?.evidence),
    p_evidence_source: str(f?.evidenceSource),
  };

  const { error } = editingId
    ? await supabase.rpc("qz_update_question", { p_question_id: str(editingId), ...fields })
    : await supabase.rpc("qz_add_question", { p_contest_id: str(contestId), ...fields });

  const questions = await loadQuestions(supabase, str(contestId));
  if (error) return { ok: false, message: blocked(error.message), questions };
  return {
    ok: true,
    message: editingId ? "저장: 문항을 고쳐 초안으로 저장함" : "저장: 초안으로 저장함",
    questions,
  };
}

export async function approveQuestion(contestId: string, questionId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("qz_approve_question", { p_question_id: str(questionId) });
  const questions = await loadQuestions(supabase, str(contestId));
  if (error) return { ok: false, message: blocked(error.message), questions };
  return { ok: true, message: "승인: 초안을 승인함", questions };
}
