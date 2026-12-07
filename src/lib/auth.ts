// 작성일시: 2026-12-07 12:24 (KST)
// 지금 로그인한 사용자와 그 프로필을 서버에서 읽는다. 브라우저가 보낸 값은 믿지 않는다.
import "server-only";
import { createClient } from "@/lib/supabase/server";

export type Profile = { display_name: string; role: "setter" | "player" };

export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { user: null, profile: null };

  const { data: profile } = await supabase
    .from("qz_profiles")
    .select("display_name, role")
    .eq("user_id", user.id)
    .maybeSingle<Profile>();

  return { user, profile };
}
