// 작성일시: 2026-12-07 18:33 (KST)
// 응시 화면(DESIGN S5, 결정 9). 대회 화면의 start-attempt나 「이어 풀기」로 연다.
// - 들어올 때 새 응시를 만들지 않는다. 자기 응시를 읽고 qz_attempt_questions로 그 응시의 문항을 가져온다.
//   그래서 새로 고치거나 다시 들어와도 같은 응시, 같은 순서다(2.2절 4번·7번).
// - 제한 시간이 지났거나 이미 낸 응시여도 문항과 선택지를 그대로 보인다(2.2절 5번, 2.6.6항).
// - 응답에 correct_choice를 넣지 않는다. qz_attempt_questions가 그 열을 돌려주지 않는다(2.3절 1번).
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { msSince } from "@/lib/kst";
import AttemptForm from "./AttemptForm";
import type { AttemptQuestion } from "./types";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function AttemptPage({ params }: PageProps<"/contests/[id]/attempt">) {
  return (
    <Suspense>
      <AttemptDetail params={params} />
    </Suspense>
  );
}

type Attempt = {
  id: string;
  started_at: string;
  submitted_at: string | null;
  is_late: boolean | null;
  score: number | null;
  leave_count: number;
};

async function AttemptDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  await connection();

  const supabase = await createClient();
  const { data: contest } = await supabase
    .from("qz_contests")
    .select("id, title")
    .eq("id", id)
    .maybeSingle<{ id: string; title: string }>();
  if (!contest) notFound();

  const back = <Link href={`/contests/${contest.id}`}>대회 화면으로</Link>;
  const { user } = await getCurrentUser();
  if (!user) {
    return (
      <section>
        <h2>{contest.title} 응시</h2>
        <p>
          응시하려면 <Link href="/login">로그인</Link>해야 합니다. {back}
        </p>
      </section>
    );
  }

  // 자기 응시만 읽는다(RLS: player_id = auth.uid(). 출제자는 자기 대회의 남의 응시도 읽히므로 player_id로 거른다).
  const { data: attempt } = await supabase
    .from("qz_attempts")
    .select("id, started_at, submitted_at, is_late, score, leave_count")
    .eq("contest_id", contest.id)
    .eq("player_id", user.id)
    .maybeSingle<Attempt>();
  if (!attempt) {
    return (
      <section>
        <h2>{contest.title} 응시</h2>
        <p>아직 이 대회의 응시를 시작하지 않았습니다. 대회 화면에서 응시를 시작하세요. {back}</p>
      </section>
    );
  }

  const { data: rows } = await supabase.rpc("qz_attempt_questions", { p_attempt_id: attempt.id });
  const questions: AttemptQuestion[] = ((rows ?? []) as AttemptQuestion[]).map((q) => ({
    position: q.position,
    question_id: q.question_id,
    body: q.body,
    choices: q.choices.map((c) => ({ no: c.no, text: c.text })),
    chosen: q.chosen,
  }));

  const submitted = attempt.submitted_at !== null;
  const initialMessage = submitted
    ? `막힘: 이미 냈음(${attempt.is_late ? "지각 제출, 0점" : `점수 ${attempt.score}점`}). 제출한 답안은 고칠 수 없음`
    : "";

  return (
    <section>
      <h2>{contest.title} 응시</h2>
      <p>문항 {questions.length}개를 모두 이 화면에서 풉니다. {back}</p>
      <AttemptForm
        attemptId={attempt.id}
        questions={questions}
        initialSubmitted={submitted}
        initialMessage={initialMessage}
        initialLeaveCount={attempt.leave_count}
        elapsedMsAtRender={msSince(attempt.started_at)}
      />
    </section>
  );
}
