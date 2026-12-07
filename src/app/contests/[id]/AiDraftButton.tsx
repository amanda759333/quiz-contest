// 작성일시: 2026-12-07 17:46 (KST)
"use client";

// ai-draft 단추(공고 2.5절 1번, 2.6.4항). 누르면 지금 source-text 칸의 글로 서버가 AI 초안 1개를 만들어 저장한다.
// - 성공하면 서버가 돌려준 문항 목록으로 초안 카드를 다시 그린다(카드 1개가 늘어난다).
// - 결과는 출제자 영역의 result 1개에 보인다. 이 단추는 result를 따로 그리지 않는다.
// - 응답을 받지 못해도(네트워크 오류, 시간 초과) 「실패」로 알리고 손으로 넣는 칸을 안내한다.
import { useTransition } from "react";
import type { ActionResult, SetterQuestion } from "./types";

const FAILED_NO_RESPONSE =
  "실패: AI 초안을 만들지 못함(서버 응답을 받지 못함). 아래 「문항 넣기」 칸에 본문, 선택지, 정답, 근거를 직접 넣고 「저장(초안)」을 누르세요.";

export default function AiDraftButton({
  contestId,
  sourceText,
  disabled,
  onResult,
}: {
  contestId: string;
  sourceText: string;
  disabled: boolean;
  onResult: (message: string, questions?: SetterQuestion[]) => void;
}) {
  const [pending, startTransition] = useTransition();

  const run = () => {
    // 전환(transition) 밖에서 먼저 보여야 기다리는 동안 화면에 남는다.
    onResult("AI 초안을 만드는 중입니다. 1분까지 걸릴 수 있습니다.");
    startTransition(async () => {
      let r: ActionResult | null = null;
      try {
        const res = await fetch("/api/ai-draft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contestId, sourceText }),
        });
        r = (await res.json().catch(() => null)) as ActionResult | null;
      } catch {
        r = null;
      }
      if (!r || typeof r.message !== "string") onResult(FAILED_NO_RESPONSE);
      else onResult(r.message, r.questions);
    });
  };

  return (
    <p>
      <button data-testid="ai-draft" type="button" disabled={disabled || pending} onClick={run}>
        {pending ? "AI 초안 만드는 중…" : "AI로 문항 초안 만들기"}
      </button>{" "}
      위 자료 칸의 글을 저장하고, 그 글로 초안 1개를 만듭니다. 승인 조건은 손으로 넣은 초안과 같습니다.
    </p>
  );
}
