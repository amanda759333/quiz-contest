// 작성일시: 2026-12-07 14:10 (KST)
// 대회 개최 화면(DESIGN S3). 출제자에게만 양식을 보인다(공고 2.2절 1번).
// 출제자가 아니면 양식을 숨기고 「막힘」을 보인다(2.4절). 서버에서는 qz_create_contest가 막는다.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import ContestForm from "./ContestForm";

export default function NewContestPage() {
  return (
    <section>
      <h2>대회 개최</h2>
      <Suspense>
        <NewContest />
      </Suspense>
    </section>
  );
}

async function NewContest() {
  const { user, profile } = await getCurrentUser();
  if (!user) redirect("/login");
  if (profile?.role !== "setter") {
    return <p data-testid="result">막힘: 출제자만 대회를 개최할 수 있음</p>;
  }
  return <ContestForm />;
}
