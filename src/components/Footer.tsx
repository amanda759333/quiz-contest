// 작성일시: 2026-12-07 11:14 (KST)
// 모든 화면 아래쪽의 커밋 번호와 제출자(공고 2.6.9항)
// NEXT_PUBLIC_ 값은 빌드할 때 글자로 박힌다. Vercel이 빌드할 때 넣는 NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA를 쓴다.

const sha = (process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7);
const submitter = process.env.NEXT_PUBLIC_SUBMITTER ?? "";

export default function Footer() {
  return (
    <footer className="site-footer">
      <span data-testid="build-sha">{sha}</span>
      <span data-testid="submitter">{submitter}</span>
    </footer>
  );
}
