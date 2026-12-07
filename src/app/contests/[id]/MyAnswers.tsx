// 작성일시: 2026-12-07 18:49 (KST)
// 내 답안(공고 2.3절 2번·3번, 2.6.7항, DESIGN 2장 「내 답안」: 대회 화면 안, 제출한 응시자에게만, my-answers-link 없음).
// - 점수(my-score)는 제출 직후부터 보인다.
// - 정답과 맞고 틀림은 정답 공개 시각(종료 시각 + 5분) 뒤에만 보인다. 판정은 DB 함수 qz_my_answers가 서버 시각 now()로 하고,
//   공개 전에는 정답 열을 NULL로 돌려준다. 그래서 이 화면이 실수해도 공개 전 응답에는 정답이 없다.
// - 공개 전에는 my-answer-row 안에 정답이나 맞고 틀림에 관한 글(「정답」, 「오답」, 「맞음」, 「틀림」, ✓)과
//   correct-choice 요소를 두지 않는다. 공개 시각 안내는 my-answers 바깥에 둔다.
import { createClient } from "@/lib/supabase/server";
import { formatKst } from "@/lib/kst";

type Row = {
  position: number;
  body: string;
  my_choice: number | null;
  my_choice_text: string | null;
  correct_choice: number | null;
  correct_choice_text: string | null;
  revealed: boolean;
  reveal_at: string;
};

export default async function MyAnswers({
  contestId,
  score,
  isLate,
}: {
  contestId: string;
  score: number | null;
  isLate: boolean | null;
}) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("qz_my_answers", { p_contest_id: contestId });
  const rows = (data ?? []) as Row[];
  const revealed = rows.length > 0 && rows[0].revealed;

  return (
    <section>
      <h3>내 답안</h3>
      {rows.length > 0 && (
        <p>
          {revealed
            ? "정답 공개 시각이 지났으므로 정답을 함께 보입니다."
            : `정답은 ${formatKst(rows[0].reveal_at)}(한국 시각, 종료 시각 + 5분) 뒤에 보입니다.`}
        </p>
      )}
      <div data-testid="my-answers" className="my-answers">
        <p>
          내 점수: <span data-testid="my-score">{score ?? 0}</span>점{isLate ? " (지각 제출)" : ""}
        </p>
        <ol className="my-answer-list">
          {rows.map((r) => (
            <li key={r.position} data-testid="my-answer-row" className="my-answer-row">
              <p>{r.body}</p>
              <p>
                내가 고른 선택지: <span data-testid="my-choice">{r.my_choice_text ?? "(고르지 않음)"}</span>
              </p>
              {revealed && r.correct_choice !== null && (
                <p>
                  정답: <span data-testid="correct-choice">{r.correct_choice_text}</span> ·{" "}
                  {r.my_choice === r.correct_choice ? "맞음" : "틀림"}
                </p>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
