// 작성일시: 2026-12-07 14:10 (KST)
"use client";

import { useActionState } from "react";
import { createContest, type ContestFormState } from "./actions";

const initial: ContestFormState = { message: "" };

// 시각 칸은 datetime-local이다(DESIGN 결정 5). 값은 한국 시각으로 읽는다(공고 2.6.10항).
// min 속성은 두지 않는다. 브라우저의 시간대로 비교해 버리기 때문이다. 지금 이후인지는 서버가 검사한다.
export default function ContestForm() {
  const [state, formAction, pending] = useActionState(createContest, initial);

  return (
    <form action={formAction} className="login-form">
      <label>
        대회 이름
        <input data-testid="contest-title" name="title" required />
      </label>
      <label>
        시작 시각(한국 시각)
        <input data-testid="contest-starts" name="starts_at" type="datetime-local" required />
      </label>
      <label>
        종료 시각(한국 시각)
        <input data-testid="contest-ends" name="ends_at" type="datetime-local" required />
      </label>
      <p>대회 길이는 6분 이상 24시간 이하입니다.</p>
      <button data-testid="contest-save" type="submit" disabled={pending}>
        저장
      </button>
      {state.message && (
        <p data-testid="result" role="alert">
          {state.message}
        </p>
      )}
    </form>
  );
}
