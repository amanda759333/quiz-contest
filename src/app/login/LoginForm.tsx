// 작성일시: 2026-12-07 12:24 (KST)
"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [message, setMessage] = useState(
    searchParams.get("error") === "github" ? "깃허브 로그인에 실패했습니다. 다시 시도해 주세요." : "",
  );
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    setMessage("");
    const { error } = await createClient().auth.signInWithPassword({
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
    });
    setPending(false);
    if (error) {
      setMessage("로그인에 실패했습니다. 이메일과 비밀번호를 확인해 주세요.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  async function onGithub() {
    setMessage("");
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) setMessage("깃허브 로그인을 시작하지 못했습니다.");
  }

  return (
    <>
      <form onSubmit={onSubmit} className="login-form">
        <label>
          이메일
          <input data-testid="login-email" name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          비밀번호
          <input
            data-testid="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        <button data-testid="login-submit" type="submit" disabled={pending}>
          로그인
        </button>
      </form>

      <p>
        <button data-testid="login-github" type="button" onClick={onGithub}>
          깃허브로 로그인
        </button>
      </p>

      {message && <p role="alert">{message}</p>}
    </>
  );
}
