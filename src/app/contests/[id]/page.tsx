// 작성일시: 2026-12-07 14:10 (KST)
// 대회 화면(DESIGN S4). 첫 화면의 contest-link로 연다.
// 로그인하지 않은 외부인도 열 수 있다(공고 2.1절). 시작 시각과 종료 시각을 보인다(2.2절 3번).
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { contestStatus, formatKst, hasStarted } from "@/lib/kst";
import Leaderboard from "./Leaderboard";
import MyAnswers from "./MyAnswers";
import SetterPanel from "./SetterPanel";
import StartAttemptButton from "./StartAttemptButton";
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
      <PlayerArea contest={contest} />
      <Leaderboard contestId={contest.id} />
    </section>
  );
}

// 응시 영역(공고 2.2절 4번, 2.6.6항). 응시자에게만 그린다.
// 출제자 영역과 함께 그려지는 일이 없으므로 result가 한 화면에 2개가 되지 않는다.
// - 응시가 없으면 start-attempt
// - 내지 않은 응시가 있으면 표지 없는 「이어 풀기」(제한 시간이나 종료 시각이 지나도 같다)
// - 낸 응시가 있으면 응시 화면 링크와 내 답안(my-answers, 다시 응시할 수 없다)
async function PlayerArea({ contest }: { contest: Contest }) {
  const { user, profile } = await getCurrentUser();
  if (!user) {
    return (
      <p>
        응시하려면 <Link href="/login">로그인</Link>하세요.
      </p>
    );
  }
  if (profile?.role !== "player") return null;

  const supabase = await createClient();
  const { data: attempt } = await supabase
    .from("qz_attempts")
    .select("id, submitted_at, is_late, score")
    .eq("contest_id", contest.id)
    .eq("player_id", user.id)
    .maybeSingle<{ id: string; submitted_at: string | null; is_late: boolean | null; score: number | null }>();

  const attemptHref = `/contests/${contest.id}/attempt`;
  return (
    <section className="player-area">
      <h3>응시</h3>
      {!attempt ? (
        <StartAttemptButton contestId={contest.id} />
      ) : attempt.submitted_at === null ? (
        <p>
          시작한 응시가 있습니다. <Link href={attemptHref}>이어 풀기</Link>
        </p>
      ) : (
        <>
          <p>
            이미 답안을 냈습니다. 한 대회에는 한 번만 응시할 수 있습니다. <Link href={attemptHref}>응시 화면 보기</Link>
          </p>
          <MyAnswers contestId={contest.id} score={attempt.score} isLate={attempt.is_late} />
        </>
      )}
    </section>
  );
}

// 출제자의 응시 목록(공고 2.2절 8번, 2.6.6항 leave-count). qz_attempt_list는 그 대회의 출제자에게만 행을 준다.
async function AttemptList({ contestId }: { contestId: string }) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("qz_attempt_list", { p_contest_id: contestId });
  const rows = (data ?? []) as {
    attempt_id: string;
    display_name: string;
    started_at: string;
    submitted_at: string | null;
    is_late: boolean | null;
    score: number | null;
    leave_count: number;
  }[];

  return (
    <section>
      <h3>응시 목록</h3>
      {rows.length === 0 ? (
        <p>아직 응시가 없습니다.</p>
      ) : (
        <table className="attempt-list">
          <thead>
            <tr>
              <th>응시자</th>
              <th>시작 시각</th>
              <th>제출</th>
              <th>점수</th>
              <th>화면을 벗어난 횟수</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.attempt_id}>
                <td>{a.display_name}</td>
                <td>{formatKst(a.started_at)}</td>
                <td>{a.submitted_at === null ? "아직 안 냄" : a.is_late ? "지각 제출" : "제출"}</td>
                <td>{a.score ?? "-"}</td>
                <td data-testid="leave-count">{a.leave_count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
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
    <>
      <SetterPanel
        contestId={contest.id}
        initialSource={source?.source_text ?? ""}
        initialQuestions={initialQuestions}
        locked={hasStarted(contest.starts_at)}
      />
      <AttemptList contestId={contest.id} />
    </>
  );
}
