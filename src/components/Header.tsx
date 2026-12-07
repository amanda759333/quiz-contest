// 작성일시: 2026-12-07 12:24 (KST)
// 공통 헤더. 로그인하면 logout 단추(공고 2.6.2항, DESIGN 2장), 안 했으면 로그인 링크.
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { signOut } from "@/app/auth/actions";

export default async function HeaderAuth() {
  const { user, profile } = await getCurrentUser();

  if (!user) {
    return <Link href="/login">로그인</Link>;
  }

  const roleName = profile?.role === "setter" ? "출제자" : profile?.role === "player" ? "응시자" : "역할 미정";
  return (
    <form action={signOut} className="header-user">
      <span>
        {profile?.display_name ?? user.email} ({roleName})
      </span>
      <button data-testid="logout" type="submit">
        로그아웃
      </button>
    </form>
  );
}
