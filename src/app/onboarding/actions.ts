// 작성일시: 2026-12-07 12:24 (KST)
"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type OnboardingState = { message: string };

export async function createProfile(
  _prev: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  const role = String(formData.get("role") ?? "");
  const displayName = String(formData.get("display_name") ?? "");

  // 역할 값 검사와 「이미 정했으면 거부」는 DB 함수 qz_create_profile이 한다(로그인 사용자는 서버에서 확인).
  const supabase = await createClient();
  const { error } = await supabase.rpc("qz_create_profile", {
    p_role: role,
    p_display_name: displayName,
  });
  if (error) {
    return { message: error.message.startsWith("막힘") ? error.message : `막힘: ${error.message}` };
  }
  redirect("/");
}
