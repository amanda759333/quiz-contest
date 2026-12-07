// 작성일시: 2026-12-07 11:14 (KST)
// 첫 화면. 로그인하지 않은 사람(외부인)도 볼 수 있다(공고 2.1절). 로그인은 머리글의 링크로 /login에서 한다.
// 대회 목록은 대회 기능을 만들 때 채운다. 표지(data-testid)는 기능이 생길 때 그 요소에 붙인다(공고 2.6절).

export default function Home() {
  return (
    <section className="home-section">
      <h2>대회 목록</h2>
      <p>아직 대회가 없습니다.</p>
    </section>
  );
}
