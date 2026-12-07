// 작성일시: 2026-12-07 16:06 (KST)
"use client";

// 문항 넣기 양식(공고 2.6.4항, 2.6.5항, DESIGN 결정 11). 화면에 이 양식 1개만 둔다.
// - 표지 8종과 question-save는 이 양식 안에만 있다. 카드의 글에는 붙이지 않는다.
// - 고칠 문항 id가 있으면 qz_update_question, 없으면 qz_add_question을 부른다.
// - 저장이 되면 문항 id와 입력 칸을 비우고 양식은 그 자리에 남는다. 페이지를 다시 불러오지 않는다.
// - noValidate: 빈 칸 검사는 브라우저가 아니라 서버가 하고 「막힘」으로 알린다(2.4절).
import type { QuestionFields } from "./types";

export const EMPTY_FIELDS: QuestionFields = {
  body: "",
  choices: ["", "", "", ""],
  correct: "",
  criterion: "",
  evidence: "",
  evidenceSource: "",
};

export default function QuestionForm({
  fields,
  setFields,
  editingId,
  onCancelEdit,
  onSave,
  pending,
}: {
  fields: QuestionFields;
  setFields: (f: QuestionFields) => void;
  editingId: string | null;
  onCancelEdit: () => void;
  onSave: () => void;
  pending: boolean;
}) {
  const set = (patch: Partial<QuestionFields>) => setFields({ ...fields, ...patch });
  const setChoice = (i: number, v: string) => {
    const choices = [...fields.choices] as QuestionFields["choices"];
    choices[i] = v;
    set({ choices });
  };

  return (
    <form
      className="setter-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSave();
      }}
    >
      {editingId && (
        <p>
          고르신 문항을 고치는 중입니다. 저장하면 초안으로 돌아갑니다.{" "}
          <button type="button" onClick={onCancelEdit}>
            고치기 그만두기
          </button>
        </p>
      )}
      <label>
        본문
        <textarea
          data-testid="question-body"
          rows={3}
          value={fields.body}
          onChange={(e) => set({ body: e.target.value })}
        />
      </label>
      {[0, 1, 2, 3].map((i) => (
        <label key={i}>
          선택지 {i + 1}
          <input
            data-testid={`question-choice-${i + 1}`}
            value={fields.choices[i]}
            onChange={(e) => setChoice(i, e.target.value)}
          />
        </label>
      ))}
      <label>
        정답(선택지 번호 1~4)
        <input
          data-testid="question-correct"
          type="number"
          min={1}
          max={4}
          value={fields.correct}
          onChange={(e) => set({ correct: e.target.value })}
        />
      </label>
      <label>
        판단 기준(최상급 표현이 있으면 필수: 무엇으로 잰 것인지, 언제 기준인지)
        <input
          data-testid="question-criterion"
          value={fields.criterion}
          onChange={(e) => set({ criterion: e.target.value })}
        />
      </label>
      <label>
        근거 문장(자료에서 그대로 따온 문장)
        <textarea
          data-testid="question-evidence"
          rows={2}
          value={fields.evidence}
          onChange={(e) => set({ evidence: e.target.value })}
        />
      </label>
      <label>
        근거의 출처
        <input
          data-testid="question-evidence-source"
          value={fields.evidenceSource}
          onChange={(e) => set({ evidenceSource: e.target.value })}
        />
      </label>
      <button data-testid="question-save" type="submit" disabled={pending}>
        저장(초안)
      </button>
    </form>
  );
}
