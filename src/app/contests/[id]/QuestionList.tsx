// 작성일시: 2026-12-07 16:06 (KST)
"use client";

// 초안 카드 목록(공고 2.6.5항, 2.6.10항, DESIGN 결정 11).
// - 카드 1개 = 문항 1개. 카드 안에 그 문항의 본문 글과 question-approve를 함께 둔다.
// - 본문은 입력 칸이 아니라 글자로 보인다. 카드 안의 글에는 양식용 표지를 붙이지 않는다.
// - 승인한 문항에는 question-approve를 두지 않는다. 「고치기」에는 표지를 붙이지 않는다.
// - 시작한 대회는 단추를 숨긴다(2.2절 3번, 2.4절). 서버도 막는다.
import type { SetterQuestion } from "./types";

export default function QuestionList({
  questions,
  locked,
  pending,
  onApprove,
  onEdit,
}: {
  questions: SetterQuestion[];
  locked: boolean;
  pending: boolean;
  onApprove: (id: string) => void;
  onEdit: (q: SetterQuestion) => void;
}) {
  if (questions.length === 0) return <p>아직 문항이 없습니다.</p>;
  const approvedCount = questions.filter((q) => q.approved).length;

  return (
    <>
      <p>
        문항 {questions.length}개 가운데 승인 {approvedCount}개(응시는 승인한 문항이 5~20개일 때만 시작할 수 있습니다)
      </p>
      <ul className="draft-list">
        {questions.map((q, n) => (
          <li key={q.id} className="draft-card">
            <p className="draft-body">{q.body}</p>
            <ol className="draft-choices">
              {q.choices.map((c, i) => (
                <li key={i}>
                  {c}
                  {q.correct_choice === i + 1 ? " (정답)" : ""}
                </li>
              ))}
            </ol>
            <p>기준: {q.criterion ?? "(없음)"}</p>
            <p>근거: {q.evidence ?? "(없음)"}</p>
            <p>출처: {q.evidence_source ?? "(없음)"}</p>
            <p>
              {n + 1}번 문항 · {q.approved ? "승인함" : "초안"}
            </p>
            {!locked && !q.approved && (
              <button data-testid="question-approve" type="button" disabled={pending} onClick={() => onApprove(q.id)}>
                승인
              </button>
            )}
            {!locked && (
              <button type="button" disabled={pending} onClick={() => onEdit(q)}>
                고치기
              </button>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
