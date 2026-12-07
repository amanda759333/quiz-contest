// 작성일시: 2026-12-07 18:33 (KST)
"use client";

// start-attempt(공고 2.6.6항). 아직 응시하지 않은 응시자에게만 보인다. 이어 푸는 링크에는 이 표지를 붙이지 않는다.
// 시작할 수 있는지(시작·종료 시각, 승인 문항 5~20개, 한 번만)는 DB 함수가 서버 시각으로 정하고,
// 막히면 이 단추 아래 result에 「막힘: …」을 보인다. 성공하면 서버가 응시 화면으로 보낸다.
import { useState, useTransition } from "react";
import { startAttempt } from "./attempt/actions";

export default function StartAttemptButton({ contestId }: { contestId: string }) {
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <>
      <p>
        <button
          data-testid="start-attempt"
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const r = await startAttempt(contestId);
              if (r && !r.ok) setMessage(r.message);
            })
          }
        >
          응시 시작
        </button>{" "}
        한 대회에 한 번만 응시할 수 있고, 시작하면 제한 시간 5분이 흐릅니다.
      </p>
      {message && (
        <p data-testid="result" role="status">
          {message}
        </p>
      )}
    </>
  );
}
