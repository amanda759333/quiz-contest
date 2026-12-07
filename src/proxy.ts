// 작성일시: 2026-12-07 12:24 (KST)
// 요청마다 Supabase 로그인 세션을 갱신하고, 역할이 없는 로그인 사용자를 /onboarding으로 보낸다.
// 로그인하지 않은 사람(외부인)은 어느 화면으로도 보내지 않는다(공고 2.1절).
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// 역할이 없어도 열 수 있어야 하는 경로
const NO_ROLE_OK = ["/onboarding", "/auth", "/login"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return response;

  const path = request.nextUrl.pathname;
  const { data: profile } = await supabase
    .from("qz_profiles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  const redirectTo = (to: string) => {
    const url = request.nextUrl.clone();
    url.pathname = to;
    url.search = "";
    const r = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  };

  if (!profile && !NO_ROLE_OK.some((p) => path === p || path.startsWith(p + "/"))) {
    return redirectTo("/onboarding");
  }
  if (profile && path === "/onboarding") {
    return redirectTo("/");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
