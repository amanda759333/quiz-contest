// 작성일시: 2026-12-07 11:14 (KST)
// 첫 화면. 로그인하지 않은 사람(외부인)도 볼 수 있다(공고 2.1절). 로그인은 머리글의 링크로 /login에서 한다.
// 대회 목록(DESIGN 결정 10): 시작 전, 진행 중, 끝난 대회를 모두 한 화면에 보인다(공고 2.6.1항, 12/04 보완).
// 시각으로 거르지 않고, 쪽 나누기·「더 보기」·limit·range를 두지 않는다.
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { contestStatus, formatKst } from "@/lib/kst";

export default function Home() {
  return (
    <section className="home-section">
      <h2>대회 목록</h2>
      <Suspense>
        <ContestNewLink />
      </Suspense>
      <Suspense fallback={<p>불러오는 중…</p>}>
        <ContestList />
      </Suspense>
    </section>
  );
}

// 대회 개최 칸은 /contests/new에 있으므로 첫 화면에 contest-new 링크를 둔다(2.6.3항). 출제자에게만 보인다.
async function ContestNewLink() {
  const { profile } = await getCurrentUser();
  if (profile?.role !== "setter") return null;
  return (
    <p>
      <Link data-testid="contest-new" href="/contests/new">
        대회 개최
      </Link>
    </p>
  );
}

type ContestRow = { id: string; title: string; starts_at: string; ends_at: string };

async function ContestList() {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("qz_contests")
    .select("id, title, starts_at, ends_at")
    .order("starts_at", { ascending: true })
    .order("id", { ascending: true })
    .returns<ContestRow[]>();

  if (error) return <p>대회 목록을 불러오지 못했습니다.</p>;
  if (!data || data.length === 0) return <p>아직 대회가 없습니다.</p>;

  return (
    <ul className="contest-list">
      {data.map((c) => (
        <li key={c.id}>
          <Link data-testid="contest-link" href={`/contests/${c.id}`}>
            {c.title}
          </Link>{" "}
          <span>
            [{contestStatus(c.starts_at, c.ends_at)}] {formatKst(c.starts_at)} ~ {formatKst(c.ends_at)}
          </span>
        </li>
      ))}
    </ul>
  );
}
