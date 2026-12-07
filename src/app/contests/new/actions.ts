// 작성일시: 2026-12-07 14:10 (KST)
"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { parseKstInput } from "@/lib/kst";

export type ContestFormState = { message: string };

export async function createContest(
  _prev: ContestFormState,
  formData: FormData,
): Promise<ContestFormState> {
  const title = String(formData.get("title") ?? "");
  const starts = parseKstInput(String(formData.get("starts_at") ?? ""));
  const ends = parseKstInput(String(formData.get("ends_at") ?? ""));
  if (!starts || !ends) {
    return { message: "막힘: 시작 시각과 종료 시각을 2026-12-15T09:00 형식으로 넣어야 함" };
  }

  // 출제자인지, 시작 시각이 지금 이후인지, 길이가 6분~24시간인지는 DB 함수 qz_create_contest가
  // 서버 시각(now())으로 검사한다(공고 2.2절 3번·5번, 2.4절). setter_id는 함수가 auth.uid()로 채운다.
  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("qz_create_contest", {
    p_title: title,
    p_starts_at: starts,
    p_ends_at: ends,
  });
  if (error || !id) {
    const msg = error?.message ?? "저장하지 못함";
    return { message: msg.startsWith("막힘") ? msg : `막힘: ${msg}` };
  }
  redirect(`/contests/${id}`);
}
