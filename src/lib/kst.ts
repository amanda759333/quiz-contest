// 작성일시: 2026-12-07 14:10 (KST)
// 한국 시각 처리(공고 2.6.10항, DESIGN 결정 5 「대회 시각 입력」).
// - 시각 칸의 값은 한국 시각으로 읽는다. 서버(Vercel)의 시간대(UTC)에 기대지 않는다.
// - 오프셋이 없는 값(datetime-local: 2026-12-15T09:00)은 +09:00을 붙여 해석한다.
// - 오프셋이 있는 값(2026-12-15T09:00:00+09:00)은 그 오프셋대로 해석한다.
// - 화면에 보이는 시각은 모두 Asia/Seoul로 보인다.

const INPUT_RE =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})?$/;

/** 시각 칸의 글을 UTC ISO 문자열로 바꾼다. 형식이 틀리거나 없는 날짜면 null. */
export function parseKstInput(raw: string): string | null {
  const m = INPUT_RE.exec(raw.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi, s, off] = m;
  const Y = +y, MO = +mo, D = +d, H = +h, MI = +mi, S = s ? +s : 0;
  if (H > 23 || MI > 59 || S > 59) return null;

  // 오프셋이 없으면 한국 시각(+09:00)
  const zone = off ?? "+09:00";
  let offsetMin = 0;
  if (zone !== "Z") {
    const sign = zone[0] === "-" ? -1 : 1;
    const oh = +zone.slice(1, 3), om = +zone.slice(4, 6);
    if (oh > 14 || om > 59) return null;
    offsetMin = sign * (oh * 60 + om);
  }

  // 2월 31일처럼 없는 날짜를 거른다(Date.UTC가 다음 달로 넘기는지 확인).
  const wall = Date.UTC(Y, MO - 1, D, H, MI, S);
  const chk = new Date(wall);
  if (chk.getUTCFullYear() !== Y || chk.getUTCMonth() !== MO - 1 || chk.getUTCDate() !== D) {
    return null;
  }
  return new Date(wall - offsetMin * 60_000).toISOString();
}

const KST_FORMAT = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** DB의 timestamptz를 「2026-12-15 09:00」(한국 시각)으로 보인다. */
export function formatKst(iso: string): string {
  return KST_FORMAT.format(new Date(iso));
}

/** 화면에 보이는 대회 상태. 표시용일 뿐이며 판정은 DB 함수가 서버 시각으로 한다. */
export function contestStatus(startsAt: string, endsAt: string, nowMs: number = Date.now()): string {
  if (nowMs < Date.parse(startsAt)) return "시작 전";
  if (nowMs < Date.parse(endsAt)) return "진행 중";
  return "끝남";
}

/** 대회가 시작했는가(서버에서 화면을 그릴 때 쓰는 표시용). 막는 판정은 DB 함수가 now()로 한다. */
export function hasStarted(startsAt: string, nowMs: number = Date.now()): boolean {
  return nowMs >= Date.parse(startsAt);
}

/** 그 시각부터 지금(서버 시각)까지 지난 밀리초. 응시 화면의 남은 시간 표시용이며, 지각 판정은 DB 함수가 now()로 한다. */
export function msSince(iso: string, nowMs: number = Date.now()): number {
  return nowMs - Date.parse(iso);
}
