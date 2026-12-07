// 작성일시: 2026-12-07 12:24 (KST)
// 깃허브 인증 뒤 돌아오는 주소. 받은 code를 세션으로 바꾸고 이 앱의 첫 화면으로 보낸다(공고 2.6.2항 login-github).
// 역할이 없으면 proxy가 /onboarding으로 보낸다.
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/`);
  }
  return NextResponse.redirect(`${origin}/login?error=github`);
}
