// 작성일시: 2026-12-07 18:33 (KST)
// 응시 화면에서 쓰는 형. correct_choice는 없다(공고 2.3절 1번, DESIGN 결정 2).

/** qz_attempt_questions가 돌려주는 1행. choices는 섞은 순서이고 no는 섞기 전 번호다. */
export type AttemptQuestion = {
  position: number;
  question_id: string;
  body: string;
  choices: { no: number; text: string }[];
  chosen: number | null;
};

export type AttemptResult = { ok: boolean; message: string };
