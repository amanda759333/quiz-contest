// 작성일시: 2026-12-07 16:06 (KST)
"use client";

// 대회의 자료 칸(공고 2.6.4항 source-text, source-save). 문항 넣기 양식보다 위에 둔다(DESIGN 결정 11).
// 문항이 하나도 없어도 저장할 수 있다(2.6.10항).
// 글은 SetterPanel이 들고 있다. ai-draft 단추도 같은 글을 쓰기 때문이다.
import { useTransition } from "react";
import { saveSource } from "./actions";

export default function SourceForm({
  contestId,
  text,
  setText,
  onResult,
}: {
  contestId: string;
  text: string;
  setText: (text: string) => void;
  onResult: (message: string) => void;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="setter-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const r = await saveSource(contestId, text);
          onResult(r.message);
        });
      }}
    >
      <label>
        대회의 자료(근거 문장은 이 글에서 그대로 따와야 승인할 수 있습니다)
        <textarea
          data-testid="source-text"
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <button data-testid="source-save" type="submit" disabled={pending}>
        자료 저장
      </button>
    </form>
  );
}
