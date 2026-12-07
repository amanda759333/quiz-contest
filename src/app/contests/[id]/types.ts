// 작성일시: 2026-12-07 16:06 (KST)
// 출제자 영역에서 쓰는 형. correct_choice는 그 대회의 출제자에게만 보내는 값이다(공고 2.3절 1번).

export type SetterQuestion = {
  id: string;
  body: string;
  choices: string[];
  correct_choice: number;
  approved: boolean;
  criterion: string | null;
  evidence: string | null;
  evidence_source: string | null;
};

export type QuestionFields = {
  body: string;
  choices: [string, string, string, string];
  correct: string;
  criterion: string;
  evidence: string;
  evidenceSource: string;
};

export type ActionResult = {
  ok: boolean;
  message: string;
  questions?: SetterQuestion[];
};
