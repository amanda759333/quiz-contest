// 작성일시: 2026-12-07 17:46 (KST)
// 오픈라우터로 문항 초안 1개를 만드는 서버 전용 코드(공고 2.5절 1번, 2.6.4항 ai-draft, 3.1.1항 기본 기능 ⑧).
// - 키는 서버 환경 변수 OPENROUTER_API_KEY에서만 읽는다. NEXT_PUBLIC_을 붙이지 않고 코드에 적지 않는다(2.7.1항, 3.2절 3번).
// - "server-only": 이 파일을 브라우저 쪽 코드가 가져오면 빌드가 실패한다.
// - 크레딧이 없는 계정이라 이름 끝에 :free가 붙은 무료 모델만 쓴다.
// - 초안이 4조건을 지키는지는 여기서 판단하지 않는다. 손으로 넣은 초안과 똑같이 승인할 때 DB 트리거가 검사한다(2.5절 3번).
//   여기서는 DB에 넣을 수 있는 모양(본문, 선택지 4개, 정답 번호 1~4)인지만 본다.
import "server-only";

// 앞의 모델이 막히거나(사용량 제한 등) 응답하지 않으면 오픈라우터가 다음 모델로 넘긴다(models 매개변수).
// 2026-12-07에 무료 모델마다 같은 가상 자료로 1번씩 불러 보고 골랐다.
// - nemotron-3.5-super-vl: 가장 빨랐고(약 11초) JSON 모양과 근거 문장 그대로 복사를 지켰다. JSON 응답 형식을 지원한다.
// - nemotron-3-ultra-550b: 더 느리지만(약 23초) 모양을 지켰고, 최상급 문항에 판단 기준까지 채웠다.
// - gemma-4 두 모델은 부를 때마다 429(사용량 제한)여서 뺐다.
export const AI_MODELS = ["nvidia/nemotron-3.5-super-vl:free", "nvidia/nemotron-3-ultra-550b-a55b:free"];

const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const TIMEOUT_MS = 50_000;
const MAX_SOURCE_CHARS = 20_000;

export type AiDraft = {
  body: string;
  choices: [string, string, string, string];
  correct: number;
  criterion: string;
  evidence: string;
  evidenceSource: string;
};

// 실패 까닭. 화면에는 「실패: …」로 보인다. 키나 요청 원문은 담지 않는다.
export class AiDraftError extends Error {}

const SYSTEM_PROMPT = `너는 퀴즈 대회의 출제를 돕는다. 출제자가 준 자료만 보고 4지선다 문항 초안 1개를 만든다.
규칙:
1. 본문(body)과 선택지는 한국어로 쓴다. 자료에 없는 사실은 쓰지 않는다.
2. 선택지(choices)는 정확히 4개이고 서로 달라야 한다. 정답(correct)은 정답 선택지의 번호(1~4)다.
3. 근거 문장(evidence)은 정답의 근거가 되는 자료의 문장을 글자 하나 바꾸지 말고 그대로 복사한다. 요약하거나 고쳐 쓰지 않는다.
4. 본문이나 선택지에 「가장」, 「최초」, 「최고」, 「제일」, 「최대」, 「최소」가 들어가면 판단 기준(criterion)에 무엇으로 잰 것인지, 언제 기준인지 적는다. 그런 말이 없으면 빈 글("")로 둔다.
5. 근거의 출처(evidence_source)는 자료 안에 출처(책, 기관, 누리집, 날짜 등)가 적혀 있을 때만 그것을 적는다. 자료에 출처가 없으면 지어내지 말고 빈 글("")로 둔다. 출제자가 직접 채운다.
6. 다른 말 없이 아래 모양의 JSON 객체 하나만 답한다.
{"body":"...","choices":["...","...","...","..."],"correct":1,"criterion":"","evidence":"...","evidence_source":""}`;

function text(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

// 모델이 ```json 울타리나 앞뒤 말을 붙여도 첫 { 부터 마지막 } 까지를 JSON으로 읽는다.
function parseJsonObject(raw: string): Record<string, unknown> {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) throw new AiDraftError("AI 응답에 JSON이 없음");
  try {
    const v = JSON.parse(raw.slice(start, end + 1));
    if (v && typeof v === "object" && !Array.isArray(v)) return v as Record<string, unknown>;
  } catch {
    // 아래에서 실패로 알린다.
  }
  throw new AiDraftError("AI 응답의 JSON을 읽지 못함");
}

function toDraft(o: Record<string, unknown>): AiDraft {
  const body = text(o.body);
  const choices = Array.isArray(o.choices) ? o.choices.map(text) : [];
  const correct = typeof o.correct === "number" ? o.correct : Number.parseInt(text(o.correct), 10);
  if (!body) throw new AiDraftError("AI가 본문을 만들지 않음");
  if (choices.length !== 4 || choices.some((c) => !c)) throw new AiDraftError("AI가 선택지 4개를 만들지 않음");
  if (!Number.isInteger(correct) || correct < 1 || correct > 4) throw new AiDraftError("AI가 정답 번호를 1~4로 주지 않음");
  return {
    body,
    choices: choices as AiDraft["choices"],
    correct,
    criterion: text(o.criterion),
    evidence: text(o.evidence),
    evidenceSource: text(o.evidence_source),
  };
}

export async function draftQuestion(sourceText: string): Promise<{ draft: AiDraft; model: string }> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new AiDraftError("서버에 AI 키가 설정되지 않음");

  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        models: AI_MODELS,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `자료:\n${sourceText.slice(0, MAX_SOURCE_CHARS)}` },
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    const timedOut = e instanceof Error && e.name === "TimeoutError";
    throw new AiDraftError(timedOut ? "AI 응답이 너무 늦음" : "AI 서버에 연결하지 못함");
  }

  const payload = (await res.json().catch(() => null)) as {
    model?: string;
    choices?: { message?: { content?: string } }[];
    error?: { message?: string };
  } | null;
  if (res.ok && !payload) throw new AiDraftError("AI 응답을 끝까지 받지 못함");
  if (!res.ok || !payload) {
    const why = text(payload?.error?.message).slice(0, 120);
    throw new AiDraftError(`AI 서버가 거절함, 상태 ${res.status}${why ? `: ${why}` : ""}`);
  }
  const content = text(payload.choices?.[0]?.message?.content);
  if (!content) throw new AiDraftError("AI가 빈 응답을 보냄");

  return { draft: toDraft(parseJsonObject(content)), model: payload.model ?? AI_MODELS[0] };
}
