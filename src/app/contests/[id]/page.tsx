// 작성일시: 2026-12-07 14:10 (KST)
// 대회 화면(DESIGN S4). 첫 화면의 contest-link로 연다.
// 로그인하지 않은 외부인도 열 수 있다(공고 2.1절). 시작 시각과 종료 시각을 보인다(2.2절 3번).
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { contestStatus, formatKst, hasStarted } from "@/lib/kst";
import SetterPanel from "./SetterPanel";
import type { SetterQuestion } from "./types";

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
    .select("id, setter_id, title, starts_at, ends_at")
    .eq("id", id)
    .maybeSingle<Contest>();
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
      <SetterArea contest={contest} />
    </section>
  );
}

type Contest = { id: string; setter_id: string; title: string; starts_at: string; ends_at: string };

// 출제자 영역: 그 대회의 출제자에게만 그린다(공고 2.2절 1번). 다른 사람에게는 자료와 문항을 보내지 않는다.
// 자료(qz_contest_sources)와 문항(qz_setter_questions)은 DB에서도 그 대회의 출제자에게만 나온다(2.3절 1번).
async function SetterArea({ contest }: { contest: Contest }) {
  const { user, profile } = await getCurrentUser();
  if (!user || profile?.role !== "setter" || user.id !== contest.setter_id) return null;

  const supabase = await createClient();
  const [{ data: source }, { data: questions }] = await Promise.all([
    supabase
      .from("qz_contest_sources")
      .select("source_text")
      .eq("contest_id", contest.id)
      .maybeSingle<{ source_text: string }>(),
    supabase.rpc("qz_setter_questions", { p_contest_id: contest.id }),
  ]);

  const initialQuestions: SetterQuestion[] = ((questions ?? []) as SetterQuestion[]).map((q) => ({
    id: q.id,
    body: q.body,
    choices: q.choices,
    correct_choice: q.correct_choice,
    approved: q.approved,
    criterion: q.criterion,
    evidence: q.evidence,
    evidence_source: q.evidence_source,
  }));

  return (
    <SetterPanel
      contestId={contest.id}
      initialSource={source?.source_text ?? ""}
      initialQuestions={initialQuestions}
      locked={hasStarted(contest.starts_at)}
    />
  );
}
