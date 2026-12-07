// 작성일시: 2026-12-07 18:49 (KST)
// 순위표(공고 2.3절 4번, 2.6.8항, DESIGN 결정 6, 2장 「순위표」: 대회 화면 안, 외부인에게도 보임, leaderboard-link 없음).
// - qz_leaderboard가 제한 시간 안에 낸 응시만, 순위·display_name·점수·걸린 시간(초)만 돌려준다. 이메일은 읽지도 않는다.
// - 점수와 걸린 시간이 모두 같으면 같은 순위, 다음 순위는 그 인원만큼 건너뛴다(rank(), 예: 1, 1, 3).
// - rank, score, elapsed 표지 안에는 숫자만 둔다. 단위는 표지 바깥(머리글)에 둔다.
import { createClient } from "@/lib/supabase/server";

type Row = { rank: number; display_name: string; score: number; elapsed: number };

export default async function Leaderboard({ contestId }: { contestId: string }) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("qz_leaderboard", { p_contest_id: contestId });
  const rows = (data ?? []) as Row[];

  return (
    <section>
      <h3>순위표</h3>
      <p>제한 시간(5분) 안에 낸 응시만 보입니다. 지각 제출과 아직 내지 않은 응시는 빠집니다.</p>
      {rows.length === 0 ? (
        <p>아직 순위표에 오른 응시가 없습니다.</p>
      ) : (
        <table className="attempt-list">
          <thead>
            <tr>
              <th>순위</th>
              <th>이름</th>
              <th>점수(맞힌 문항 수)</th>
              <th>걸린 시간(초)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} data-testid="leaderboard-row">
                <td data-testid="rank">{Number(r.rank)}</td>
                <td data-testid="name">{r.display_name}</td>
                <td data-testid="score">{Number(r.score)}</td>
                <td data-testid="elapsed">{Number(r.elapsed)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
