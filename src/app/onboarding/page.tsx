// 작성일시: 2026-12-07 12:24 (KST)
// 첫 로그인 뒤 역할 선택(공고 2.1절 「첫 로그인 뒤 화면에서 선택하기」). 이 화면에는 채점용 표지를 붙이지 않는다.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import OnboardingForm from "./OnboardingForm";

export default function OnboardingPage() {
  return (
    <section>
      <h2>역할 선택</h2>
      <p>처음 한 번만 고릅니다. 정한 역할은 바꿀 수 없습니다.</p>
      <Suspense>
        <Onboarding />
      </Suspense>
    </section>
  );
}

async function Onboarding() {
  const { user, profile } = await getCurrentUser();
  if (!user) redirect("/login");
  if (profile) redirect("/");

  const meta = user.user_metadata ?? {};
  const suggested = String(meta.user_name ?? meta.name ?? "").slice(0, 40);
  return <OnboardingForm suggestedName={suggested} />;
}
