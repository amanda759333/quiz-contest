// 작성일시: 2026-12-07 16:06 (KST)
"use client";

// 대회 화면의 출제자 영역. 그 대회의 출제자에게만 그린다(page.tsx에서 확인).
// 순서: 자료 칸 → ai-draft 단추 → 문항 넣기 양식(1개) → result → 초안 카드 목록(DESIGN 결정 11).
// result는 이 영역에 1개만 두고, 자료 저장·AI 초안·문항 저장·승인의 결과를 모두 여기에 보인다(2.6.6항).
import { useState, useTransition } from "react";
import { approveQuestion, saveQuestion } from "./actions";
import AiDraftButton from "./AiDraftButton";
import QuestionForm, { EMPTY_FIELDS } from "./QuestionForm";
import QuestionList from "./QuestionList";
import SourceForm from "./SourceForm";
import type { QuestionFields, SetterQuestion } from "./types";

export default function SetterPanel({
  contestId,
  initialSource,
  initialQuestions,
  locked,
}: {
  contestId: string;
  initialSource: string;
  initialQuestions: SetterQuestion[];
  locked: boolean;
}) {
  const [sourceText, setSourceText] = useState(initialSource);
  const [questions, setQuestions] = useState(initialQuestions);
  const [fields, setFields] = useState<QuestionFields>(EMPTY_FIELDS);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  const save = () =>
    startTransition(async () => {
      const r = await saveQuestion(contestId, editingId, fields);
      if (r.questions) setQuestions(r.questions);
      if (r.ok) {
        setEditingId(null);
        setFields(EMPTY_FIELDS);
      }
      setMessage(r.message);
    });

  const approve = (id: string) =>
    startTransition(async () => {
      const r = await approveQuestion(contestId, id);
      if (r.questions) setQuestions(r.questions);
      setMessage(r.message);
    });

  const edit = (q: SetterQuestion) => {
    setEditingId(q.id);
    setFields({
      body: q.body,
      choices: [q.choices[0] ?? "", q.choices[1] ?? "", q.choices[2] ?? "", q.choices[3] ?? ""],
      correct: String(q.correct_choice),
      criterion: q.criterion ?? "",
      evidence: q.evidence ?? "",
      evidenceSource: q.evidence_source ?? "",
    });
    setMessage("");
  };

  return (
    <section className="setter-panel">
      <h3>출제자 영역</h3>
      {locked ? (
        <p>시작 시각이 지난 대회는 자료와 문항을 고치거나 승인할 수 없습니다.</p>
      ) : (
        <>
          <h4>자료</h4>
          <SourceForm contestId={contestId} text={sourceText} setText={setSourceText} onResult={setMessage} />
          <h4>AI 초안</h4>
          <AiDraftButton
            contestId={contestId}
            sourceText={sourceText}
            disabled={pending}
            onResult={(m, qs) => {
              if (qs) setQuestions(qs);
              setMessage(m);
            }}
          />
          <h4>문항 넣기</h4>
          <QuestionForm
            fields={fields}
            setFields={setFields}
            editingId={editingId}
            onCancelEdit={() => {
              setEditingId(null);
              setFields(EMPTY_FIELDS);
            }}
            onSave={save}
            pending={pending}
          />
        </>
      )}
      {message && (
        <p data-testid="result" role="status">
          {message}
        </p>
      )}
      <h4>문항</h4>
      <QuestionList questions={questions} locked={locked} pending={pending} onApprove={approve} onEdit={edit} />
    </section>
  );
}
