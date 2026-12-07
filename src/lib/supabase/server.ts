// 작성일시: 2026-12-07 11:14 (KST)
// 서버용 Supabase 클라이언트(서버 컴포넌트, 서버 함수, 라우트 처리기). publishable 키와 로그인 쿠키만 쓴다.
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // 서버 컴포넌트에서는 쿠키를 쓸 수 없다. 세션 갱신은 로그인 단계에서 proxy로 처리한다.
          }
        },
      },
    },
  );
}
