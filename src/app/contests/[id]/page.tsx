// 작성일시: 2026-12-07 14:10 (KST)
// 대회 화면(DESIGN S4). 첫 화면의 contest-link로 연다.
// 로그인하지 않은 외부인도 열 수 있다(공고 2.1절). 시작 시각과 종료 시각을 보인다(2.2절 3번).
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { contestStatus, formatKst } from "@/lib/kst";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function ContestPage({ params }: PageProps<"/contests/[id]">) {
  return (
    <Suspense>
      <ContestDetail params={params} />
    </Suspense>
  );
}

async function ContestDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  await connection();
  const supabase = await createClient();
  const { data: contest } = await supabase
    .from("qz_contests")
    .select("id, title, starts_at, ends_at")
    .eq("id", id)
    .maybeSingle<{ id: string; title: string; starts_at: string; ends_at: string }>();
  if (!contest) notFound();

  return (
    <section>
      <h2>{contest.title}</h2>
      <dl className="contest-times">
        <dt>시작 시각</dt>
        <dd>{formatKst(contest.starts_at)} (한국 시각)</dd>
        <dt>종료 시각</dt>
        <dd>{formatKst(contest.ends_at)} (한국 시각)</dd>
        <dt>상태</dt>
        <dd>{contestStatus(contest.starts_at, contest.ends_at)}</dd>
      </dl>
    </section>
  );
}
