// 작성일시: 2026-12-07 12:24 (KST)
// 로그인 화면(공고 2.6.1항 「로그인 칸은 첫 화면이나 /login 화면에 둠」, 2.6.2항)
import { Suspense } from "react";
import LoginForm from "./LoginForm";

export default function LoginPage() {
  return (
    <section>
      <h2>로그인</h2>
      <Suspense>
        <LoginForm />
      </Suspense>
    </section>
  );
}
