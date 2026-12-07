// 작성일시: 2026-12-07 18:33 (KST)
"use client";

// 응시 화면의 문항과 제출(공고 2.2절 4·5·7·8번, 2.6.6항, DESIGN 결정 3·7·9).
// - 그 응시의 문항 전체를 1개 화면에 보인다. 「다음」 단추로 나누지 않는다.
// - 문항마다 attempt-question 요소 1개, 그 안에 answer-choice 4개를 둔다.
//   answer-choice의 value는 섞기 전 선택지 번호다. 고른 값은 이 번호로 저장된다(2.7.3항 choice).
// - 제한 시간이 지나도 문항, 선택지, submit-answers를 숨기거나 막거나 다른 화면으로 보내지 않는다.
//   남은 시간은 서버가 준 「시작 뒤 지난 시간」에서 센 표시일 뿐이고, 지각 판정은 제출 때 DB가 한다.
// - 화면 이탈(다른 탭·창)은 한 번 나갈 때 1회만 센다. 횟수는 응시자에게 글로 보이고 출제자의 응시 목록에도 보인다.
// - result는 이 화면에 1개만 둔다.
import { useEffect, useRef, useState, useTransition } from "react";
import { recordLeave, saveResponse, submitAttempt } from "./actions";
import type { AttemptQuestion } from "./types";

const LIMIT_MS = 5 * 60 * 1000;

function mmss(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}분 ${String(s % 60).padStart(2, "0")}초`;
}

export default function AttemptForm({
  attemptId,
  questions,
  initialSubmitted,
  initialMessage,
  initialLeaveCount,
  elapsedMsAtRender,
}: {
  attemptId: string;
  questions: AttemptQuestion[];
  initialSubmitted: boolean;
  initialMessage: string;
  initialLeaveCount: number;
  elapsedMsAtRender: number;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>(() => {
    const a: Record<string, number> = {};
    for (const q of questions) if (q.chosen != null) a[q.question_id] = q.chosen;
    return a;
  });
  const [submitted, setSubmitted] = useState(initialSubmitted);
  const [message, setMessage] = useState(initialMessage);
  const [leaveCount, setLeaveCount] = useState(initialLeaveCount);
  const [sinceRenderMs, setSinceRenderMs] = useState(0);
  const [pending, startTransition] = useTransition();

  // 남은 시간 표시. 브라우저 시계의 절대 시각은 쓰지 않고, 화면을 연 뒤 흐른 시간만 더한다.
  useEffect(() => {
    const mountedAt = performance.now();
    const t = setInterval(() => setSinceRenderMs(performance.now() - mountedAt), 1000);
    return () => clearInterval(t);
  }, []);

  // 화면 이탈 기록. 나가 있는 동안은 다시 세지 않는다.
  const away = useRef(false);
  const submitStarted = useRef(false);
  useEffect(() => {
    if (submitted) return;
    const leave = () => {
      if (away.current) return;
      away.current = true;
      recordLeave(attemptId).then((r) => {
        if (r.ok && typeof r.count === "number") setLeaveCount(r.count);
      });
    };
    const back = () => {
      away.current = false;
    };
    const onVisibility = () => (document.visibilityState === "hidden" ? leave() : back());
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", leave);
    window.addEventListener("focus", back);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", leave);
      window.removeEventListener("focus", back);
    };
  }, [attemptId, submitted]);

  const choose = (questionId: string, no: number) => {
    if (submitted) {
      setMessage("막힘: 이미 냈음(제출한 답안은 고칠 수 없음)");
      return;
    }
    setAnswers((a) => ({ ...a, [questionId]: no }));
    saveResponse(attemptId, questionId, no).then((r) => {
      // 제출을 누른 뒤 늦게 돌아온 저장 오류(「이미 냈음」)가 제출 결과를 덮지 않게 한다.
      // 제출은 고른 답 전체를 함께 보내므로 중간 저장이 실패해도 답이 빠지지 않는다.
      if (!r.ok && !submitStarted.current) setMessage(r.message);
    });
  };

  const submit = () =>
    startTransition(async () => {
      submitStarted.current = true;
      const r = await submitAttempt(attemptId, answers);
      if (r.ok) setSubmitted(true);
      setMessage(r.message);
    });

  const remainingMs = LIMIT_MS - (elapsedMsAtRender + sinceRenderMs);

  return (
    <>
      <p>
        제한 시간은 모든 응시자에게 같은 5분입니다(서버 시각 기준).{" "}
        {submitted
          ? "이 응시는 이미 냈습니다."
          : remainingMs > 0
            ? `남은 시간: ${mmss(remainingMs)}`
            : "제한 시간이 지났습니다. 지금 내도 접수되지만 지각 제출(0점)로 기록됩니다."}
      </p>
      <p>응시 화면을 {leaveCount}번 벗어났습니다. 이 횟수는 출제자에게 보입니다.</p>

      <form
        className="attempt-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {questions.map((q) => (
          <div key={q.question_id} data-testid="attempt-question" className="attempt-question">
            <p>
              <strong>{q.position}.</strong> {q.body}
            </p>
            <div role="radiogroup" aria-label={`${q.position}번 문항의 선택지`} className="choice-list">
              {q.choices.map((c) => (
                <button
                  key={c.no}
                  type="button"
                  role="radio"
                  aria-checked={answers[q.question_id] === c.no}
                  data-testid="answer-choice"
                  value={c.no}
                  className="choice"
                  onClick={() => choose(q.question_id, c.no)}
                >
                  {c.text}
                </button>
              ))}
            </div>
          </div>
        ))}
        <p>
          <button data-testid="submit-answers" type="submit" disabled={pending}>
            답안 제출
          </button>
        </p>
      </form>

      {message && (
        <p data-testid="result" role="status">
          {message}
        </p>
      )}
    </>
  );
}
