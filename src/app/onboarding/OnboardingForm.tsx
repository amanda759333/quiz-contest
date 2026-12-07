// 작성일시: 2026-12-07 12:24 (KST)
"use client";

import { useActionState } from "react";
import { createProfile, type OnboardingState } from "./actions";

const initial: OnboardingState = { message: "" };

export default function OnboardingForm({ suggestedName }: { suggestedName: string }) {
  const [state, formAction, pending] = useActionState(createProfile, initial);

  return (
    <form action={formAction} className="login-form">
      <fieldset>
        <legend>역할</legend>
        <label>
          <input type="radio" name="role" value="setter" required /> 출제자
        </label>
        <label>
          <input type="radio" name="role" value="player" required /> 응시자
        </label>
      </fieldset>
      <label>
        표시 이름(순위표에 보임, 1~40자)
        <input name="display_name" defaultValue={suggestedName} maxLength={40} required />
      </label>
      <button type="submit" disabled={pending}>
        정하기
      </button>
      {state.message && <p role="alert">{state.message}</p>}
    </form>
  );
}
