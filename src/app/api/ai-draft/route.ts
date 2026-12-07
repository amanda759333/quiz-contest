// 작성일시: 2026-12-07 17:46 (KST)
// ai-draft 단추가 부르는 서버 라우트(공고 2.5절 1번·2번, 2.6.4항, DESIGN 결정 8 「AI 초안」).
// 순서:
// 1. qz_save_source로 단추를 누를 때의 source-text 글을 저장한다.
//    이 DB 함수가 로그인·출제자·자기 대회·시작 전(서버 시각)·빈 자료를 모두 검사하고 「막힘: …」을 낸다.
//    자료를 먼저 저장해야 AI 초안의 근거 문장을 그 자료로 검사할 수 있다(2.5절 3번).
// 2. 오픈라우터로 초안 1개를 만든다. 실패하면 「실패: …」와 함께 손으로 넣는 칸을 안내한다(2.5절 2번).
// 3. qz_add_question(origin='ai')으로 넣는다. 언제나 approved=false로 들어가고,
//    승인할 때 손으로 넣은 초안과 똑같이 트리거가 4조건을 검사한다(2.5절 3번).
// 오픈라우터 키는 lib/ai/openrouter.ts가 서버 환경 변수에서만 읽고, 이 응답에는 담지 않는다.
import { NextResponse } from "next/server";
import { AiDraftError, draftQuestion } from "@/lib/ai/openrouter";
import { createClient } from "@/lib/supabase/server";
import { blocked, loadQuestions, str } from "@/app/contests/[id]/setter-data";
import type { ActionResult } from "@/app/contests/[id]/types";

export const maxDuration = 60;

const MANUAL_GUIDE = "아래 「문항 넣기」 칸에 본문, 선택지, 정답, 근거를 직접 넣고 「저장(초안)」을 누르세요.";

function reply(status: number, result: ActionResult) {
  return NextResponse.json(result, { status });
}

export async function POST(request: Request) {
  const input = (await request.json().catch(() => null)) as { contestId?: unknown; sourceText?: unknown } | null;
  const contestId = str(input?.contestId);
  const sourceText = str(input?.sourceText);
  const supabase = await createClient();

  const { error: sourceError } = await supabase.rpc("qz_save_source", {
    p_contest_id: contestId,
    p_source_text: sourceText,
  });
  if (sourceError) return reply(400, { ok: false, message: blocked(sourceError.message) });

  let made;
  try {
    made = await draftQuestion(sourceText);
  } catch (e) {
    const why = e instanceof AiDraftError ? e.message : "알 수 없는 오류";
    return reply(502, {
      ok: false,
      message: `실패: AI 초안을 만들지 못함(${why}). ${MANUAL_GUIDE}`,
      questions: await loadQuestions(supabase, contestId),
    });
  }

  const { draft, model } = made;
  const { error } = await supabase.rpc("qz_add_question", {
    p_contest_id: contestId,
    p_body: draft.body,
    p_choices: draft.choices,
    p_correct_choice: draft.correct,
    p_criterion: draft.criterion,
    p_evidence: draft.evidence,
    p_evidence_source: draft.evidenceSource,
    p_origin: "ai",
  });
  const questions = await loadQuestions(supabase, contestId);
  if (error) return reply(400, { ok: false, message: blocked(error.message), questions });

  // 승인은 DB가 검사한다. 여기서는 승인 전에 고쳐야 할 곳을 미리 알려 줄 뿐이다.
  const todo: string[] = [];
  const norm = (s: string) => s.replace(/\r\n/g, "\n");
  if (!draft.evidence || !norm(sourceText).includes(norm(draft.evidence))) todo.push("근거 문장이 자료에 그대로 있는지");
  if (!draft.evidenceSource) todo.push("근거의 출처");
  const check = todo.length ? `승인 전에 「고치기」로 ${todo.join(", ")}를 채우거나 고치세요.` : "내용을 확인한 뒤 승인하세요.";
  return reply(200, { ok: true, message: `저장: AI 초안을 만들어 초안으로 저장함(모델 ${model}). ${check}`, questions });
}
