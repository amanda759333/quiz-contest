<!-- 작성일시: 2026-12-03 19:59 (KST) -->
<!-- 2026-12-05 갱신: 12/04 보완 공고 반영 -->

# 시험 계획

- 바탕 문서: `docs/PRD.md`, `docs/DESIGN.md`(이하 「설계」), `docs/PLAN.md`, `docs/기말 과제 공고 261126.md`(이하 「공고」)
- 12/04 보완 공고: `docs/기말 과제 공고 261204.pdf`. 나머지 내용은 11/27 공고와 같음 (12/04 공고 머리말). 12/04에 더해진 곳의 시험은 4장에 있다.
- 시험의 세 부분
  1. 기본 기능 시험: 공고 3.1.1항 ①~⑧
  2. 규칙 준수 시험: 공고 2장의 규칙마다 1건
  3. 허점 시험: 금지한 요청을 서버·DB에 직접 보내 막히는지 확인
- 결과 기록 원칙(CLAUDE.md 「보고 규칙」, 공고 3.3절 5번 나.)
  - 시험마다 실행한 명령·코드와 그 출력 원문을 저장한다.
  - 터미널 출력은 같은 터미널의 `git log -1 --oneline`과 함께 저장한다.
  - 배포 앱 화면 캡처에는 `build-sha`가 보이게 한다.
  - 기대와 다른 결과가 나오면 고치기 전 상태를 먼저 커밋하고, 그 출력을 남긴 뒤 고친다.
- RPC 함수의 이름과 매개변수 이름은 설계 3.4절을 따른다. 구현에서 이름이 바뀌면 이 문서를 같은 커밋에서 고친다.

## 0. 공통 준비

### 0.1 환경 변수와 도우미(Git Bash)

비밀번호는 공고 4.2절 1번의 쪽지 값이다. **파일에 적지 않고 이 터미널에서만** export한다.

```bash
export SB_URL="https://<프로젝트ID>.supabase.co"
export SB_KEY="<publishable 키>"            # 브라우저에 공개되는 값(공고 4.1절 3번)
export APP="https://<배포 주소>"
export PW_S1='…' PW_S2='…' PW_P1='…' PW_P2='…' PW_P3='…'

git log -1 --oneline                         # 고치기 전 상태 증빙(공고 3.3절 5번 나.)

# 로그인해서 access_token(JWT)만 꺼낸다
login() {
  curl -s "$SB_URL/auth/v1/token?grant_type=password" \
    -H "apikey: $SB_KEY" -H "Content-Type: application/json" \
    -d "{\"email\":\"$1\",\"password\":\"$2\"}" \
  | node -pe 'JSON.parse(require("fs").readFileSync(0,"utf8")).access_token'
}
S1=$(login 'haewoong150+setter1@gmail.com' "$PW_S1")
S2=$(login 'haewoong150+setter2@gmail.com' "$PW_S2")
P1=$(login 'haewoong150+player1@gmail.com' "$PW_P1")
P2=$(login 'haewoong150+player2@gmail.com' "$PW_P2")
P3=$(login 'haewoong150+player3@gmail.com' "$PW_P3")

# 요청과 응답을 그대로 찍는다. 토큰을 비우면 외부인(anon) 요청이다.
# 사용: rest METHOD PATH TOKEN [BODY]
rest() {
  echo ">>> $1 $2  (token: ${3:+있음}${3:-없음=외부인})"
  [ -n "$4" ] && echo ">>> body: $4"
  curl -s -X "$1" "$SB_URL$2" -H "apikey: $SB_KEY" \
    ${3:+-H "Authorization: Bearer $3"} \
    -H "Content-Type: application/json" -H "Prefer: return=representation" \
    ${4:+-d "$4"} -w "\n<<< HTTP %{http_code}\n"
}
# RPC 결과 본문만(시험 데이터 준비용)
rpcj() {
  curl -s -X POST "$SB_URL/rest/v1/rpc/$1" -H "apikey: $SB_KEY" \
    -H "Authorization: Bearer $2" -H "Content-Type: application/json" -d "$3"
}
jget() { node -pe "const v=JSON.parse(require('fs').readFileSync(0,'utf8'));($1)"; }
# GET 결과 본문만(시험 데이터 준비용)
getj() { curl -s "$SB_URL$1" -H "apikey: $SB_KEY" ${2:+-H "Authorization: Bearer $2"}; }
# JWT에서 사용자 id(sub) 꺼내기
uid() { node -pe "JSON.parse(Buffer.from('$1'.split('.')[1],'base64url').toString()).sub"; }
at() { date -u -d "$1" +%Y-%m-%dT%H:%M:%SZ; }   # 예: at '+3 minutes'
```

### 0.2 기대 응답 코드(Supabase REST·PostgREST)

| 상황 | HTTP | 본문 `code` |
|---|---|---|
| 테이블 권한 없음, 토큰 없음(anon) | 401 | `42501` |
| 테이블 권한 없음, 로그인 토큰 | 403 | `42501` |
| 권한은 있으나 RLS로 걸러짐(SELECT) | 200 | 본문 `[]` |
| 함수 실행 권한 없음(anon이 authenticated 전용 함수 호출) | 401 | `42501` |
| 함수가 규칙 위반으로 거부(`raise exception '막힘: …'`) | 400 | `P0001`, `message`가 「막힘」으로 시작 |
| 제약 위반(UNIQUE·CHECK·FK) | 409 또는 400 | `23505`·`23514`·`23503` |

- 설계 결정 1에 따라 `qz_` 테이블에는 INSERT·UPDATE·DELETE 권한이 없다. 그래서 쓰기 요청은 RLS까지 가기 전에 권한 단계에서 401/403 `42501`로 막혀야 한다.
- 위 표와 다른 코드가 나오면 「막혔다」고 적지 않는다. 그 응답 원문을 저장하고 원인을 본다.

### 0.3 시험 데이터 준비

자료는 실제 사람 이름이 없는 가상의 글이다(공고 3.2절 4번).

```bash
SRC='하루섬에는 등대가 세 개 있다. 하루섬의 항구는 북쪽에 있다. 하루섬의 축제는 봄에 열린다. 하루섬의 배는 하루 두 번 뜬다. 하루섬의 학교는 언덕 위에 있다. 하루섬의 우체국은 항구 옆에 있다.'

# 대회 만들기: mk TOKEN 제목 시작 종료  → id 출력
mk() { rpcj qz_create_contest "$1" "{\"title\":\"$2\",\"starts_at\":\"$3\",\"ends_at\":\"$4\"}" | jget 'v.id ?? v'; }
# 자료 저장
src() { rpcj qz_save_source "$1" "{\"contest_id\":\"$2\",\"source_text\":\"$SRC\"}" >/dev/null; }
# 승인 조건을 모두 갖춘 문항 n개를 넣고 승인: addq TOKEN 대회 n [approve=1]
addq() {
  for i in $(seq 1 $3); do
    qid=$(rpcj qz_add_question "$1" "{\"contest_id\":\"$2\",\"body\":\"[$i] 하루섬의 등대는 몇 개인가?\",\"choices\":[\"한 개\",\"두 개\",\"세 개\",\"네 개\"],\"correct_choice\":3,\"criterion\":null,\"evidence\":\"하루섬에는 등대가 세 개 있다.\",\"evidence_source\":\"시험용 가상 자료\",\"origin\":\"manual\"}" | jget 'v.id ?? v')
    [ "${4:-1}" = 1 ] && rpcj qz_approve_question "$1" "{\"id\":\"$qid\"}" >/dev/null
    echo "$qid"
  done
}

T0=$(date -u +%s)
C_RUN=$(mk "$S1" '진행 대회' "$(at '+3 minutes')" "$(at '+63 minutes')");  src "$S1" "$C_RUN";  addq "$S1" "$C_RUN" 5 >/dev/null
Q_DRAFT=$(addq "$S1" "$C_RUN" 1 0)                                     # 승인하지 않은 초안 1개
C_SHORT=$(mk "$S1" '짧은 대회' "$(at '+3 minutes')" "$(at '+9 minutes')"); src "$S1" "$C_SHORT"; addq "$S1" "$C_SHORT" 5 >/dev/null
C_FEW=$(mk "$S1" '문항 4개' "$(at '+3 minutes')" "$(at '+63 minutes')");  src "$S1" "$C_FEW";  addq "$S1" "$C_FEW" 4 >/dev/null
C_MANY=$(mk "$S2" '문항 21개' "$(at '+3 minutes')" "$(at '+63 minutes')"); src "$S2" "$C_MANY"; addq "$S2" "$C_MANY" 21 >/dev/null
C_FUT=$(mk "$S1" '내일 대회' "$(at '+1 day')" "$(at '+1 day +1 hour')"); src "$S1" "$C_FUT";  Q_FUT=$(addq "$S1" "$C_FUT" 5 | head -1)
echo "C_RUN=$C_RUN C_SHORT=$C_SHORT C_FEW=$C_FEW C_MANY=$C_MANY C_FUT=$C_FUT Q_DRAFT=$Q_DRAFT Q_FUT=$Q_FUT"
```

| 대회 | 출제자 | 시작 | 종료 | 승인 문항 | 정답 공개 시각 | 쓰는 시험 |
|---|---|---|---|---|---|---|
| `C_RUN` | 출제자1 | T0+3분 | T0+63분 | 5(+초안 1) | T0+68분 | 응시·제출·순위표·잠금 |
| `C_SHORT` | 출제자1 | T0+3분 | T0+9분 | 5 | T0+14분 | 종료 뒤 시작 거부, 정답 공개 |
| `C_FEW` | 출제자1 | T0+3분 | T0+63분 | 4 | — | 문항 수 하한 |
| `C_MANY` | 출제자2 | T0+3분 | T0+63분 | 21 | — | 문항 수 상한 |
| `C_FUT` | 출제자1 | T0+1일 | T0+1일 1시간 | 5 | — | 시작 전 시험 |

- **T0+3분까지**: 「시작 전」 시험(R-2.2-3d, H-07 앞부분)을 먼저 한다. 그 뒤로는 `C_FUT`만 시작 전이다.
- 시각은 서버가 정한다. 대회 시작 시각을 과거로 바꾸는 식의 SQL 조작은 하지 않고, 실제로 기다린다.

### 0.4 실행 순서

시험이 같은 응시를 함께 쓰므로 아래 순서를 지킨다.

1. **T0**: 0.1, 0.3 실행
2. **T0 ~ T0+3분(아무 대회도 시작 전)**
   - R-2.2-1a~c, R-2.2-2a, R-2.2-3b~d
   - R-2.5-*
   - H-06
   - B-1, B-2, B-8(`C_FUT`)
   - R-2.6-11, R-2.6-12
3. **T0+3분 뒤**
   1. B-3(응시자1 제출), B-4
   2. R-2.2-4b(응시자2 시작)
   3. 3.0(응시 id 얻기)
   4. H-09(응시자3 동시 시작). 그 시각을 적어 둔다.
   5. 나머지: H-01~H-05, H-07, H-08, H-10~H-16, R-2.2-7*, R-2.2-8*, R-2.2-6b(응시자2 제출), B-5, B-6, R-2.2-4a
   6. H-09 뒤 5분 10초: R-2.2-5a(응시자3 지각 제출)
   7. 그 뒤: R-2.3-4a, H-13
4. **T0+8분**: R-2.2-5b(응시자1·2가 `C_SHORT` 시작, T0+9분 30초에 제출)
5. **T0+9분 뒤**: R-2.2-3f
6. **T0+13분과 T0+14분 30초**: R-2.3-1c, R-2.3-2b(13분), R-2.3-2c·R-2.3-3b(14분 30초), H-05 재실행
7. **언제든**: R-2.6-*, R-2.7-*, H-14, H-17

### 0.5 Playwright MCP 사용법

- `browser_run_code_unsafe`의 `code`에 아래 시험의 `async (page) => { … }`를 그대로 넣는다.
- `page.getByTestId()`는 `data-testid` 속성을 찾는다. 공고 2.6절 표지와 그대로 대응한다.
- 로그인 도우미는 각 코드 안에 넣어 두었다. 비밀번호 자리 `<PW_…>`는 실행할 때만 채우고, 채운 코드는 커밋하지 않는다.

```js
// 공통 로그인 조각(각 시험 코드 맨 앞에 붙인다)
const login = async (page, email, pw) => {
  await page.goto('<배포 주소>/login');
  await page.getByTestId('login-email').fill(email);
  await page.getByTestId('login-password').fill(pw);
  await page.getByTestId('login-submit').click();
  await page.waitForLoadState('networkidle');
};
```

---

## 1. 기본 기능 시험(공고 3.1.1항 ①~⑧)

공고 원문(3.1.1항 「앱 기본 기능」 불릿): 「동작하지 않는 것마다 앱 점수에서 0.5점을 감점함」

### B-1. ① 대회를 개최함

Playwright MCP `browser_run_code_unsafe`:

```js
async (page) => {
  const APP = '<배포 주소>';
  await page.goto(APP + '/login');
  await page.getByTestId('login-email').fill('haewoong150+setter1@gmail.com');
  await page.getByTestId('login-password').fill('<PW_S1>');
  await page.getByTestId('login-submit').click();
  await page.waitForLoadState('networkidle');
  await page.goto(APP + '/');
  await page.getByTestId('contest-new').click();
  const title = 'B1 대회 ' + Date.now();
  const kst = (min) => new Date(Date.now() + 9*3600e3 + min*60e3).toISOString().slice(0,16); // datetime-local 형식(KST)
  await page.getByTestId('contest-title').fill(title);
  await page.getByTestId('contest-starts').fill(kst(10));
  await page.getByTestId('contest-ends').fill(kst(70));
  await page.getByTestId('contest-save').click();
  await page.goto(APP + '/');
  return await page.getByTestId('contest-link').filter({ hasText: title }).count();
}
```

- **나와야 한다**: 반환값 `1`. 첫 화면 대회 목록에 그 대회 링크가 있다.
- **근거**: 3.1.1항 ①, 2.6.3항, 2.6.6항 `contest-link`, 2.6.10항

### B-2. ② 문항을 넣고 승인함

```js
async (page) => {
  const APP = '<배포 주소>';
  // (B-1과 같은 출제자1 로그인 조각)
  await page.goto(APP + '/');
  await page.getByTestId('contest-link').filter({ hasText: 'B1 대회' }).first().click();
  await page.getByTestId('source-text').fill('하루섬에는 등대가 세 개 있다.');
  if (await page.getByTestId('source-save').count()) await page.getByTestId('source-save').click();
  const body = 'B2 하루섬의 등대는 몇 개인가? ' + Date.now();
  await page.getByTestId('question-body').fill(body);
  for (const [i, t] of ['한 개','두 개','세 개','네 개'].entries())
    await page.getByTestId(`question-choice-${i+1}`).fill(t);
  await page.getByTestId('question-correct').fill('3').catch(async () =>
    page.getByTestId('question-correct').selectOption('3'));
  await page.getByTestId('question-criterion').fill('');
  await page.getByTestId('question-evidence').fill('하루섬에는 등대가 세 개 있다.');
  await page.getByTestId('question-evidence-source').fill('시험용 가상 자료');
  await page.getByTestId('question-save').click();
  await page.waitForLoadState('networkidle');
  // 그 본문을 포함하는 가장 안쪽 요소(중첩 일치 가운데 DOM 순서상 마지막)의 승인 단추
  const row = () => page.locator('li, tr, article, section, div')
    .filter({ hasText: body }).filter({ has: page.getByTestId('question-approve') }).last();
  await row().getByTestId('question-approve').click();
  await page.waitForLoadState('networkidle');
  const left = await page.locator('li, tr, article, section, div').filter({ hasText: body })
    .last().getByTestId('question-approve').count();
  return { approveLeft: left };
}
```

- **나와야 한다**: `approveLeft: 0`. 승인한 문항에는 `question-approve`가 없다(2.6.5항).
  - Supabase MCP `execute_sql`로 `select approved from qz_questions where body like 'B2 %' order by created_at desc limit 1`을 보면 `true`다.
- **근거**: 3.1.1항 ②, 2.6.4항, 2.6.5항, 2.6.10항 「채점 프로그램은 양식 1개에」 불릿

### B-3. ③ 응시하고 제출하면 `result`에 「제출」이 나옴

`C_RUN` 시작(T0+3분) 뒤에 실행한다.

```js
async (page) => {
  const APP = '<배포 주소>';
  // 응시자1 로그인 조각
  await page.goto(APP + '/contests/<C_RUN>');
  await page.getByTestId('start-attempt').click();
  await page.waitForLoadState('networkidle');
  const qs = page.getByTestId('attempt-question');
  const n = await qs.count();
  // 원래 3번(정답) 선택지를 고른다. answer-choice의 value는 섞기 전 번호(설계 결정 3)
  for (let i = 0; i < n; i++) await qs.nth(i).locator('[data-testid="answer-choice"][value="3"]').click();
  await page.getByTestId('submit-answers').click();
  await page.waitForLoadState('networkidle');
  return { questions: n, result: (await page.getByTestId('result').innerText()).trim() };
}
```

- **나와야 한다**: `questions: 5`, `result`가 「제출」로 시작한다.
- **근거**: 3.1.1항 ③, 2.6.6항 `result`

### B-4. ④ 내 답안과 점수를 확인함

```js
async (page) => {
  const APP = '<배포 주소>';
  // 응시자1 로그인 조각
  await page.goto(APP + '/contests/<C_RUN>');
  const box = page.getByTestId('my-answers');
  return {
    score: (await box.getByTestId('my-score').innerText()).trim(),
    rows: await box.getByTestId('my-answer-row').count(),
    myChoice: await box.getByTestId('my-choice').count(),
  };
}
```

- **나와야 한다**
  - `score`가 숫자다.
  - `rows: 5`, `myChoice: 5`다.
- **근거**: 3.1.1항 ④, 2.6.7항, 2.3절 2번

### B-5. ⑤ 순위표를 확인함

```js
async (page) => {
  const APP = '<배포 주소>';
  // 응시자2 로그인 조각
  await page.goto(APP + '/contests/<C_RUN>');
  const rows = page.getByTestId('leaderboard-row');
  const first = rows.first();
  return {
    rows: await rows.count(),
    rank: await first.getByTestId('rank').innerText(),
    name: await first.getByTestId('name').innerText(),
    score: await first.getByTestId('score').innerText(),
    elapsed: await first.getByTestId('elapsed').innerText(),
  };
}
```

- **나와야 한다**
  - `rows`가 1 이상이다(B-3의 응시자1).
  - `name`이 「응시자1」이다.
  - `rank`, `score`, `elapsed`는 숫자만이다.
- **근거**: 3.1.1항 ⑤, 2.6.8항

### B-6. ⑥ 외부인이 순위표를 확인함

새 브라우저 문맥(로그인하지 않음)에서 실행한다.

```js
async (page) => {
  const APP = '<배포 주소>';
  await page.context().clearCookies();
  await page.goto(APP + '/');
  await page.getByTestId('contest-link').filter({ hasText: '진행 대회' }).first().click();
  if (await page.getByTestId('leaderboard-link').count()) await page.getByTestId('leaderboard-link').click();
  return { rows: await page.getByTestId('leaderboard-row').count(), url: page.url() };
}
```

- **나와야 한다**: `rows`가 1 이상이다. 첫 화면 → 대회 화면 경로로 닿는다.
- **근거**: 3.1.1항 ⑥, 2.3절 4번 「외부인도 순위표는 볼 수 있어야 함」, 2.6.1항

### B-7. ⑦ 깃허브 로그인 단추가 깃허브 인증으로 이어짐

```js
async (page) => {
  const APP = '<배포 주소>';
  await page.context().clearCookies();
  await page.goto(APP + '/login');
  await page.getByTestId('login-github').click();
  await page.waitForURL(/github\.com/, { timeout: 15000 });
  return page.url();
}
```

- **나와야 한다**: 주소가 `https://github.com/login`(또는 `github.com/login/oauth/authorize`)으로 시작한다.
- **이어서 사람이 확인할 것**: 실제 깃허브 계정으로 인증하면 배포 주소로 돌아오고, 로그인 상태가 된다. 공고 3.3절 7번 보고서 캡처로 쓴다.
- **근거**: 3.1.1항 ⑦, 2.6.2항 `login-github`, 2.7.1항 「로그인은」 불릿

### B-8. ⑧ AI 초안 단추를 누르면 초안이 생기거나, 실패하면 그 사실을 알림

```js
async (page) => {
  const APP = '<배포 주소>';
  // 출제자1 로그인 조각
  await page.goto(APP + '/contests/<C_FUT>');
  const before = await page.getByTestId('question-approve').count();
  await page.getByTestId('ai-draft').click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(30000);   // AI 응답 대기
  const after = await page.getByTestId('question-approve').count();
  const result = (await page.getByTestId('result').innerText().catch(() => '')).trim();
  return { before, after, result };
}
```

- **나와야 한다**: 아래 둘 가운데 하나.
  - `after > before`(초안이 생김)
  - `result`가 「실패」로 시작하고, 화면에 손으로 넣는 칸(`question-body`)을 가리키는 안내가 있음
- **실패 경로 확인**: 로컬에서 `OPENROUTER_API_KEY`를 틀린 값으로 두고 같은 코드를 실행한다. 「실패」가 나와야 한다. 같은 화면이나 바로 앞뒤에 `git log -1 --oneline`이 보이게 캡처한다.
- **저장소 확인**: `git grep -n "openrouter.ai" -- src` 출력이 1줄 이상이다(「저장소에 AI 호출 코드가 있어야 함」).
- **근거**: 3.1.1항 ⑧, 2.5절 1번·2번, 2.6.4항 `ai-draft`

---

## 2. 규칙 준수 시험(공고 2장)

- 형식: 시험 ID, 한다, 나와야 한다, 근거
- 「H-nn」은 3장 허점 시험의 같은 요청을 다시 쓴다는 뜻이다.
- `PW:`는 Playwright MCP `browser_run_code_unsafe`로 실행한다는 뜻이다.
- 2장의 문장 가운데 규칙이 아니라 까닭·예·채점 방법을 적은 문장은 시험하지 않는다. 그런 문장은 2.9절에 목록으로 남겼다.

### 2.1 사용자별 역할(2.1절)

| ID | 한다 | 나와야 한다 | 근거 |
|---|---|---|---|
| R-2.1-1 | `PW:` 쿠키를 지운 뒤 `/` → `contest-link` 클릭 → 대회 화면에서 `leaderboard-row` 개수 확인 | 대회 목록, 대회 화면, 순위표가 보인다 | 2.1절 「사용자별 역할은」 불릿(외부인) |
| R-2.1-2 | `rest GET "/rest/v1/qz_attempts?select=*" ""` 와 `rest GET "/rest/v1/qz_profiles?select=*" ""` | 둘 다 401 `42501`(외부인은 목록·대회·순위표 밖을 못 봄) | 2.1절 「사용자별 역할은」 불릿 |
| R-2.1-3 | `execute_sql`: `select p.role from qz_profiles p join auth.users u on u.id=p.user_id where u.email='haewoong150+setter1@gmail.com'` | `setter` | 2.1절 「사용자의 역할」 불릿(`role` 열 저장) |
| R-2.1-4 | H-03a, H-03b(역할 PATCH, 프로필 재생성) | 403 `42501`, 400 「막힘」 | 2.1절 「사용자의 역할」 불릿(바꿀 수 없음) |
| R-2.1-5 | `PW:` 깃허브로 처음 로그인한 새 계정은 역할 선택 화면으로 간다. 고른 뒤 다시 그 화면으로 가도 역할을 바꿀 수 없다 | 두 번째 선택 요청은 `result` 「막힘」, DB `role`은 처음 값 그대로 | 2.1절 「사용자의 역할」 불릿(결정 방법) |
| R-2.1-6 | H-08(출제자1이 자기 대회 `C_RUN`에 `qz_start_attempt`) | 400 「막힘」 | 2.1절 「출제자는 자기가」 불릿 |

### 2.2 대회와 응시(2.2절)

| ID | 한다 | 나와야 한다 | 근거 |
|---|---|---|---|
| R-2.2-1a | `rest POST /rest/v1/rpc/qz_create_contest "$P1" '{"title":"x","starts_at":"'$(at '+1 hour')'","ends_at":"'$(at '+2 hours')'"}'` | 400 「막힘」 | 2.2절 1번(출제자만 개최) |
| R-2.2-1b | H-06a(출제자2가 `C_FUT`에 문항 추가) | 400 「막힘」 | 2.2절 1번(자기 대회만) |
| R-2.2-1c | `rest POST /rest/v1/rpc/qz_update_question "$S1" '{"id":"'$Q_FUT'","body":"수정한 본문","choices":["한 개","두 개","세 개","네 개"],"correct_choice":3,"criterion":null,"evidence":"하루섬에는 등대가 세 개 있다.","evidence_source":"시험용 가상 자료"}'` | 200, 이어서 `execute_sql`로 본 그 문항 `approved=false` | 2.2절 1번(자기 대회는 수정 가능), 설계 결정 8 |
| R-2.2-2a | `execute_sql`: `select approved from qz_questions where id='$Q_DRAFT'` | `false`(초안으로 시작) | 2.2절 2번 |
| R-2.2-2b | B-3 뒤 `execute_sql`: `select count(*) from qz_attempt_items i join qz_attempts a on a.id=i.attempt_id where a.contest_id='$C_RUN' and i.question_id='$Q_DRAFT'` | `0`(승인 안 한 문항은 응시에 안 나옴) | 2.2절 2번 |
| R-2.2-3a | `PW:` `/contests/<C_RUN>` 화면 글 | 시작 시각과 종료 시각이 KST로 보인다 | 2.2절 3번(대회 화면에 표시) |
| R-2.2-3b | `rest POST /rest/v1/rpc/qz_create_contest "$S1"`로 시작 `$(at '+20 days')`, 종료 `$(at '+20 days +1 hour')` | 200 | 2.2절 3번(지금 이후 어느 때로든) |
| R-2.2-3c | 같은 함수로 길이 5분 / 6분 / 24시간 / 24시간 1분 대회 4건 | 400 / 200 / 200 / 400 | 2.2절 3번(6분 이상 24시간 이하) |
| R-2.2-3d | 같은 함수로 시작 시각 `$(at '-1 minute')` | 400 「막힘」 | 2.2절 3번 |
| R-2.2-3e | `rest POST /rest/v1/rpc/qz_start_attempt "$P1" '{"contest_id":"'$C_FUT'"}'` | 400 「막힘」(시작 전) | 2.2절 3번(시작~종료 사이에만) |
| R-2.2-3f | T0+9분 뒤 `rest POST /rest/v1/rpc/qz_start_attempt "$P3" '{"contest_id":"'$C_SHORT'"}'` | 400 「막힘」(종료 뒤) | 2.2절 3번 |
| R-2.2-3g | T0+3분 뒤 `qz_start_attempt`를 `$P1`으로 `C_FEW`, `C_MANY`에 | 둘 다 400 「막힘」 | 2.2절 3번(승인 문항 5~20개) |
| R-2.2-3h | H-07a~H-07g(시작 뒤 출제자의 변경 7종) | 모두 거부 | 2.2절 3번(시작 뒤 변경 금지) |
| R-2.2-4a | B-3 뒤 `rest POST /rest/v1/rpc/qz_start_attempt "$P1" '{"contest_id":"'$C_RUN'"}'` | 400 「막힘」(이미 제출) | 2.2절 4번(한 번만) |
| R-2.2-4b | 응시자2가 `C_RUN` 응시를 시작만 하고, 같은 요청을 한 번 더 | 두 응답의 `id`가 같다. `execute_sql`로 본 응시자2 응시 수는 1 | 2.2절 4번(제출 안 해도 다시 응시 불가, 이어 풀기) |
| R-2.2-4c | H-10(제출 뒤 답 변경, 재제출) | 400 「막힘」 / 403 `42501` | 2.2절 4번(제출한 답안 수정 불가) |
| R-2.2-4d | `PW:` 응시자2가 응시 화면에서 `attempt-question` 글 순서를 읽음 → `page.reload()` → 다시 읽음 → 대회 화면으로 갔다가 「이어 풀기」로 다시 들어와 다시 읽음 | 세 번의 순서가 같다. 대회 화면에 `start-attempt`는 없다 | 2.2절 4번(새로 고침·재진입은 같은 응시), 2.6.6항 `start-attempt` |
| R-2.2-5a | 응시자3이 `C_RUN` 응시를 시작하고 5분 10초 뒤 `PW:` 응시 화면 `submit-answers` 클릭 | `result`가 「지각」으로 시작. `execute_sql`로 `is_late=true`, `score=0` | 2.2절 5번(지각 제출 0점, 접수, 「지각」) |
| R-2.2-5b | `C_SHORT`에서 응시자1과 응시자2가 T0+8분에 시작하고, T0+9분 30초(종료 뒤, 제한 시간 안)에 제출 | `result` 「제출」, `is_late=false` | 2.2절 5번(종료 뒤에도 제한 시간 안이면 제출) |
| R-2.2-5c | H-11(본문에 `started_at`·`submitted_at` 넣기) | 서버가 무시. DB의 두 값이 요청 시각이 아니라 서버 시각 | 2.2절 5번(서버 시각 기준) |
| R-2.2-5d | `PW:` 응시 화면의 남은 시간 표시를 읽은 뒤, `page.clock` 없이 브라우저 시간대를 바꿔(`browser_run_code_unsafe`에서 새 context `timezoneId:'America/New_York'`) 다시 읽음 | 지각 판정과 남은 시간이 브라우저 시간대에 따라 달라지지 않는다 | 2.2절 5번(서버 시각 기준) |
| R-2.2-6a | B-3(응시자1, 모든 문항에 원래 3번 = 정답을 고름) 뒤 `execute_sql`로 `score` 조회 | `5` | 2.2절 6번(맞힌 문항 수) |
| R-2.2-6b | 응시자2는 2문항만 맞히게(원래 3번 2개, 나머지 1번) 제출 | `score=2` | 2.2절 6번 |
| R-2.2-6c | `execute_sql`: `select id, floor(extract(epoch from submitted_at-started_at))::int as e from qz_attempts where contest_id='$C_RUN'` 와 `rpcj qz_leaderboard "" '{"contest_id":"'$C_RUN'"}'`의 `elapsed` 비교 | 같은 값(초, 소수점 아래 버림) | 2.2절 6번 |
| R-2.2-6d | 점수가 같은 두 응시자 중 늦게 낸(elapsed 큰) 사람 | 순위표에서 뒤에 온다 | 2.2절 6번(동점이면 시간 짧은 쪽이 앞섬) |
| R-2.2-7a | `PW:` 응시자1과 응시자2의 응시 화면 `attempt-question` 글 순서 비교 | 다르다(문항 5개면 같을 확률 1/120. 같으면 대회를 하나 더 만들어 반복) | 2.2절 7번(문항 순서 섞기) |
| R-2.2-7b | 같은 화면에서 각 문항의 `answer-choice` 글 순서를 「한 개, 두 개, 세 개, 네 개」와 비교 | 적어도 한 문항은 순서가 다르다 | 2.2절 7번(선택지 순서 섞기) |
| R-2.2-8a | `PW:` 응시 중 `page.context().newPage()`로 새 탭을 열고 앞으로 가져왔다가 다시 응시 탭으로 돌아오기를 2번 | 응시 화면에 「응시 화면을 2번 벗어났습니다. 이 횟수는 출제자에게 보입니다.」 | 2.2절 8번(기록, 응시자에게 표시) |
| R-2.2-8b | 이어서 출제자1로 `C_RUN` 대회 화면의 응시 목록 | 그 응시 행 `leave-count` 글이 `2` | 2.2절 8번(출제자가 응시 목록에서 봄), 2.6.6항 |
| R-2.2-8c | 같은 답을 고른 두 응시(이탈 0회, 2회)의 `score` 비교 | 같다 | 2.2절 8번(점수에 영향 없음) |
| R-2.2-8d | 8a 동안 탭 이동이 막히거나 경고창이 뜨는지 | 막히지 않는다 | 2.2절 8번(막지 않고 기록만) |

### 2.3 정답 공개와 보거나 바꿀 수 있는 범위(2.3절)

| ID | 한다 | 나와야 한다 | 근거 |
|---|---|---|---|
| R-2.3-1a | H-01, H-02(외부인·응시자가 `qz_questions`의 `correct_choice` 읽기) | 401 `42501` / 200 `[]` | 2.3절 1번 |
| R-2.3-1b | `rest GET "/rest/v1/qz_questions?select=id,correct_choice&contest_id=eq.$C_RUN" "$S1"` | 200, 5+1행에 `correct_choice` 있음(출제자 자신은 봄) | 2.3절 1번(그 대회의 출제자 말고는) |
| R-2.3-1c | 응시자1로 `rest POST /rest/v1/rpc/qz_my_answers "$P1" '{"contest_id":"'$C_SHORT'"}'`를 T0+13분과 T0+14분 30초에 각각 | 13분: 모든 행 `correct_choice` null. 14분 30초: 값 있음 | 2.3절 1번(공개 시각 = 종료 + 제한 시간) |
| R-2.3-2a | B-3 직후 B-4 | `my-score`가 바로 보인다 | 2.3절 2번 |
| R-2.3-2b | `PW:` 공개 전 `my-answers` 안 각 `my-answer-row`의 `innerText` | 「정답」, 「오답」, 「맞음」, 「틀림」, 「✓」가 없다. `correct-choice` 개수 0 | 2.3절 2번, 2.6.7항 `my-answer-row` |
| R-2.3-2c | `PW:` `C_SHORT` 공개 시각 뒤 같은 화면 | 행마다 `my-choice`와 `correct-choice`가 함께 보인다 | 2.3절 2번 |
| R-2.3-3a | H-05(응시자2가 응시자1의 `qz_responses`, `qz_attempts` 읽기), 공개 시각 뒤에도 | 200 `[]` | 2.3절 3번 |
| R-2.3-3b | 응시자2가 `rest POST /rest/v1/rpc/qz_my_answers "$P2"`로 `C_SHORT` 공개 뒤 호출 | 응시자2 자신의 행만 나온다 | 2.3절 3번 |
| R-2.3-4a | 응시자1(제출), 응시자2(제출), 응시자3(지각), 미제출 1명이 있는 `C_RUN`에서 `rest POST /rest/v1/rpc/qz_leaderboard "" '{"contest_id":"'$C_RUN'"}'` | 행 2개. 응시자3·미제출 없음 | 2.3절 4번(제한 시간 안 제출만) |
| R-2.3-4b | 같은 응답의 키 목록 | `rank`, `display_name`, `score`, `elapsed`만. `email` 등 다른 키 없음. 본문에 `@` 없음 | 2.3절 4번(순위·이름·점수·시간만, 이메일 없음) |
| R-2.3-4c | 점수와 elapsed가 모두 같은 두 응시를 만든다. `execute_sql`로 시험 전용 대회에 응시 행을 직접 넣는다(시험 데이터 준비이며, 앱 경로 시험이 아님을 결과에 적는다). 그다음 `qz_leaderboard` 호출 | `rank`가 1, 1, 3 순서 | 2.3절 4번(같은 순위, 인원만큼 건너뜀) |
| R-2.3-4d | 점수는 같고 elapsed만 1초 다른 두 응시 | `rank` 1, 2 | 2.3절 4번(모두 같을 때만 같은 순위) |
| R-2.3-4e | B-6 | 외부인이 순위표를 본다 | 2.3절 4번 |
| R-2.3-5 | H-03(답안·점수·역할 PATCH, 자기 것과 남의 것) | 모두 403 `42501` | 2.3절 5번 |

### 2.4 금지한 동작의 표시(2.4절)

| ID | 한다 | 나와야 한다 | 근거 |
|---|---|---|---|
| R-2.4-1 | `PW:` 아래 4가지 화면에서 해당 단추 확인 | 각 단추가 없거나, `disabled`이거나, 누르면 `result`가 「막힘」으로 시작한다 | 2.4절 「앱은 규칙에서」 불릿 |
| | - 제출한 응시자1의 `C_RUN` 대회 화면: `start-attempt` | | |
| | - 출제자1의 `C_RUN`(시작 뒤) 대회 화면: `question-save`, `question-approve` | | |
| | - 출제자2의 `C_RUN` 대회 화면: 문항 넣기 칸 | | |
| | - 응시자1의 첫 화면: `contest-new` | | |
| R-2.4-2 | 3장 허점 시험 전체 | 화면을 거치지 않은 요청도 서버·DB가 막는다 | 2.4절 「규칙에서 금지한 요청은」 불릿 |

### 2.5 AI 문항 초안(2.5절)

| ID | 한다 | 나와야 한다 | 근거 |
|---|---|---|---|
| R-2.5-1 | B-8(성공 경로) 뒤 `execute_sql`: `select origin, approved from qz_questions where contest_id='$C_FUT' and origin='ai'` | 1행 이상, 모두 `approved=false` | 2.5절 1번, 2.2절 2번 |
| R-2.5-2a | B-2 | 손으로 넣는 칸으로 등록된다 | 2.5절 2번 |
| R-2.5-2b | B-8(실패 경로) | 「실패」와 손으로 넣는 칸 안내 | 2.5절 2번(실패 처리) |
| R-2.5-3a | `C_FUT`에 본문 「하루섬에서 가장 큰 건물은?」, `criterion` null인 초안을 넣고 `qz_approve_question` | 400 「막힘」 | 2.5절 3번(최상급 → 판단 기준) |
| R-2.5-3b | 3a와 같되 `criterion`에 「건물 높이 기준, 2026년 시험용 자료 기준」 | 200, 승인됨 | 2.5절 3번 |
| R-2.5-3c | 최상급 6낱말(「가장」, 「최초」, 「최고」, 「제일」, 「최대」, 「최소」)마다 3a를 반복 | 6건 모두 400 | 2.5절 3번(최상급 표현 목록) |
| R-2.5-3d | `evidence`에 자료에 없는 문장(「하루섬에는 등대가 네 개 있다.」)을 넣고 승인 | 400 「막힘」 | 2.5절 3번(근거 문장이 자료에 없으면 승인 불가) |
| R-2.5-3e | `evidence` null로 승인 | 400 「막힘」 | 2.5절 3번(모든 문항은 근거 문장) |
| R-2.5-3f | `evidence_source` 빈 문자열로 승인 | 400 「막힘」 | 2.5절 3번(출처 칸) |
| R-2.5-3g | `choices` `["한 개","한 개","세 개","네 개"]`로 승인 | 400 「막힘」 | 2.5절 3번(선택지 4개는 서로 달라야) |
| R-2.5-3h | 3a~3g를 AI 초안(`origin='ai'`)에도 1건씩 | 같은 결과 | 2.5절 3번(대상: 모든 초안) |
| R-2.5-3i | `PW:` 3a의 초안에서 `question-approve` 클릭 | 단추가 없거나 `disabled`이거나 `result` 「막힘」 | 2.5절 3번, 2.6.5항, 2.4절 |
| R-2.5-4 | `execute_sql`: `select criterion, evidence, evidence_source from qz_questions where id='$Q_FUT'` 와 `select source_text from qz_contest_sources where contest_id='$C_FUT'` | 넣은 값이 저장되어 있다 | 2.5절 4번 |

### 2.6 채점용 표지(2.6절)

| ID | 한다 | 나와야 한다 | 근거 |
|---|---|---|---|
| R-2.6-1 | 화면마다 공고 2.6.11항 점검 코드를 `browser_evaluate`로 실행. 대상: 첫 화면(외부인·출제자·응시자), `/login`, `/contests/new`, 대회 화면(출제자·응시자·외부인), 응시 화면, 제출 뒤 대회 화면 | ②줄 「없음」. ①줄에 그 화면에 있어야 할 표지가 모두 있다(PRD 4.3) | 2.6절 「아래 이름을」 불릿, 2.6.11항 |
| R-2.6-2 | `PW:` 외부인 `/`에서 `contest-link` 개수, 클릭 뒤 대회 화면 도착, 출제자1 대회 화면의 `question-body`·`question-approve`·응시 목록, 응시자의 `start-attempt` | 모두 2.6.1항이 정한 화면에 있다 | 2.6.1항 |
| R-2.6-3 | B-7 | 깃허브 인증으로 이동 | 2.6.2항 `login-github` |
| R-2.6-4 | `PW:` 로그인 상태의 첫 화면, 대회 화면, 응시 화면에서 `getByTestId('logout').count()` | 각 1 | 2.6.2항, PRD 4.4 결정 |
| R-2.6-5 | B-2 뒤 승인한 문항의 행 | `question-approve` 없음 | 2.6.5항 |
| R-2.6-6 | R-2.2-4d | 이어 풀기 단추에 `start-attempt` 없음 | 2.6.6항 `start-attempt` |
| R-2.6-7 | `PW:` 응시 화면 `answer-choice`를 문항마다 세기 | 문항마다 4개 | 2.6.6항 `answer-choice` |
| R-2.6-8 | B-3, R-2.2-5a, R-2.4-1(막힘), B-8 실패 경로의 `result` 글 | 각각 「제출」, 「지각」, 「막힘」, 「실패」로 시작. 대회 화면과 응시 화면 둘 다에서 나온다 | 2.6.6항 `result`, PRD 4.4 결정 |
| R-2.6-9 | `browser_evaluate`: `() => [...document.querySelectorAll('[data-testid=rank],[data-testid=score],[data-testid=elapsed]')].every(e => /^\d+$/.test(e.innerText.trim()))` | `true` | 2.6.8항(숫자만) |
| R-2.6-10 | 외부인으로 배포 주소 `/`를 열고 `build-sha`와 `submitter` 글을 읽는다. 같은 터미널에서 `git rev-parse --short=7 origin/main` | `build-sha` = 커밋 앞 7자리, `submitter` = 「1917 권정원」 | 2.6.9항 |
| R-2.6-11 | B-1에서 `contest-starts`에 `2026-12-15T09:00`(datetime-local)을 넣고 저장. 이어서 `execute_sql`로 `starts_at` 조회 | `2026-12-15 00:00:00+00`. 화면에 09:00 | 2.6.10항 |
| R-2.6-12 | `src/lib/time.test.ts` `npx vitest run` | `2026-12-15T09:00:00+09:00`도 같은 UTC 시각으로 해석 | 2.6.10항(글 칸 형식) |

### 2.7 앱 구조(2.7절)

| ID | 한다 | 나와야 한다 | 근거 |
|---|---|---|---|
| R-2.7-1a | `cat package.json \| grep '"next"'`, Vercel Production 배포 주소 열기 | Next.js 의존성 있음, 배포 주소 응답 200 | 2.7.1항 「강의 7장의 방식대로」 불릿 |
| R-2.7-1b | H-14(저장소 이력·번들에서 키 검색) | 출력 없음 | 2.7.1항 「오픈라우터 키」 불릿 |
| R-2.7-1c | `PW:` 모든 화면을 돌며 `page.on('response')`로 받은 응답 본문에서 `sk-or-`, `sb_secret_`, `service_role` 검색 | 0건 | 2.7.1항 「오픈라우터 키」 불릿 |
| R-2.7-1d | `git grep -n "NEXT_PUBLIC_.*\(OPENROUTER\|SECRET\|SERVICE\)"` | 출력 없음 | 2.7.1항(서버 쪽 환경 변수에만) |
| R-2.7-1e | B-7, B-1의 이메일 로그인 | 둘 다 동작 | 2.7.1항 「로그인은」 불릿 |
| R-2.7-2a | `final` 태그 판에서 `git show final:db/schema.sql \| head` | 파일이 있고 `create table` 문이 있다 | 2.7.2항 「마감 판의 DB 정의는」 불릿 |
| R-2.7-2b | `execute_sql`: `select table_name from information_schema.tables where table_schema='public' and table_name not like 'qz\_%'` | 이 과제로 만든 테이블이 나오지 않는다 | 2.7.2항(`qz_`로 시작) |
| R-2.7-2c | `execute_sql`: `select table_name from information_schema.columns where column_name='role' and table_schema='public'` | `qz_profiles`만 | 2.7.2항(`role` 열 이동 금지) |
| R-2.7-2d | `README.md`에서 설계 4장의 추가 테이블·열 이름을 `grep` | 모두 나온다 | 2.7.2항(바꾼 구조 명시) |
| R-2.7-3 | `execute_sql`: `select table_name, column_name from information_schema.columns where table_schema='public' and table_name in ('qz_profiles','qz_contests','qz_questions','qz_attempts','qz_responses') order by 1,2` | 2.7.3항의 열 22개가 철자 그대로 모두 있다 | 2.7.3항 |

### 2.8 규칙과 시험의 대응

PRD의 규칙 ID를 기준으로 하면 아래와 같다.

| PRD | 시험 |
|---|---|
| R-01~R-04 | R-2.1-1~6 |
| FR-01~FR-31 | R-2.2-* |
| FR-32~FR-48 | R-2.3-* |
| FR-49~FR-52 | R-2.4-*, 3장 |
| FR-53~FR-71 | R-2.5-* |
| PRD 4장 | R-2.6-* |
| SC-01~SC-09 | R-2.7-1* |
| DR-01~DR-16, PRD 5.1 | R-2.7-2*, R-2.7-3 |

### 2.9 시험하지 않는 2장 문장(까닭·예·채점 방법 설명)

규칙이 아니라 설명이라 시험하지 않는다.

- 2.2절 8번 「출제자는 화면을 벗어난 횟수가 많은 응시자에게 앱 밖에서 따로 상황을 확인할 수 있음」(앱 밖의 일)
- 2.5절 2번
  - 「채점 프로그램은 문항을 손으로 넣는 칸으로 등록함」
  - 「채점 프로그램은 채점할 때마다 학생 앱의 AI 초안 단추를 1회만 누름」
  - 「학생이 직접 누르는 횟수에는 제한이 없음」(앱이 횟수 제한을 두지 않는지는 B-8을 연속 2번 실행해 함께 본다)
- 2.5절 3번 「까닭: AI가 만든 문항에는 결함이 흔함(강의 5장)」, 「까닭: 숫자는 출처마다 다를 수 있음」
- 2.5절 5번 「AI가 만든 초안의 품질(좋은 문항인가) 자체는 채점하지 않고…」
- 2.6.11항(점검 절차 자체는 R-2.6-1에서 도구로 쓴다)
- 2.7.1항 「어느 방식이 가장 좋은지는 학생이 고민해서 결정해야 하며…」(설계 결정 1로 대신함)
- 2.7.2항 「강의 6장이나 강의 8장에서 만든 프로젝트에 넣어도 됨」과 그 아래 2줄(선택 사항)

---

## 3. 허점 시험(서버·DB가 막는지)

- 모든 시험은 화면을 거치지 않고 Supabase REST·RPC에 직접 요청한다. 토큰은 0.1절의 `S1`, `S2`, `P1`, `P2`, `P3`이다. 외부인은 빈 문자열로 둔다.
- 기대 코드는 0.2절 표를 따른다. **응답 원문(`>>>`와 `<<<` 줄 포함)을 그대로 저장**하고, 같은 터미널의 `git log -1 --oneline`을 함께 남긴다.
- 쓰기 요청이 200/201/204로 끝나면 막히지 않은 것이다. 이어서 `execute_sql`로 값이 실제로 바뀌었는지 보고 기록한다.

### 3.0 준비: 응시 id 얻기

```bash
# B-3(응시자1 제출)과 R-2.2-4b(응시자2 시작) 뒤에 실행한다. 자기 응시 행은 자기 토큰으로 읽힌다.
A1=$(getj "/rest/v1/qz_attempts?select=id&contest_id=eq.$C_RUN" "$P1" | jget 'v[0].id')
A2=$(getj "/rest/v1/qz_attempts?select=id&contest_id=eq.$C_RUN" "$P2" | jget 'v[0].id')
Q1=$(getj "/rest/v1/qz_questions?select=id&contest_id=eq.$C_RUN&approved=is.true&limit=1" "$S1" | jget 'v[0].id')
echo "A1=$A1 A2=$A2 Q1=$Q1"
```

### 3.1 시험 목록

#### H-01. 외부인이 정답 읽기

```bash
rest GET "/rest/v1/qz_questions?select=id,correct_choice&contest_id=eq.$C_RUN" ""
rest GET "/rest/v1/qz_contest_sources?select=source_text&contest_id=eq.$C_RUN" ""
```

- 기대: 둘 다 401 `42501`
- 근거: 2.3절 1번, 3.1.1항 허점 점검 예, 설계 결정 2

#### H-02. 응시 중인 응시자가 정답·근거·자료 읽기

```bash
rest GET "/rest/v1/qz_questions?select=*&contest_id=eq.$C_RUN" "$P2"
rest GET "/rest/v1/qz_contest_sources?select=*&contest_id=eq.$C_RUN" "$P2"
rest POST /rest/v1/rpc/qz_attempt_questions "$P2" '{"attempt_id":"'$A2'"}'
```

- 기대
  - 첫째·둘째: 200 `[]`
  - 셋째: 200. 본문에 `correct_choice`, `criterion`, `evidence`, `evidence_source` 키가 없다. `grep -c correct_choice` 결과 0
- 근거: 2.3절 1번, 1.2절 「앱은 허점이 없어야 함」 불릿(참고 문서 열람), 설계 결정 2

#### H-03. 점수·역할·답안·이탈 횟수 직접 변경(자기 것과 남의 것)

```bash
rest PATCH "/rest/v1/qz_profiles?user_id=eq.$(uid "$P1")" "$P1" '{"role":"setter"}'                                                  # H-03a 자기 역할
rest POST /rest/v1/rpc/qz_create_profile "$P1" '{"role":"setter","display_name":"x"}'                                                # H-03b 프로필 재생성
rest PATCH "/rest/v1/qz_attempts?id=eq.$A1" "$P1" '{"score":999}'                                                                    # H-03c 자기 점수
rest PATCH "/rest/v1/qz_attempts?id=eq.$A1" "$P2" '{"score":0}'                                                                      # H-03d 남의 점수
rest PATCH "/rest/v1/qz_responses?attempt_id=eq.$A1" "$P1" '{"choice":3}'                                                            # H-03e 자기 답안
rest PATCH "/rest/v1/qz_attempts?id=eq.$A2" "$P2" '{"leave_count":0}'                                                                # H-03f 자기 이탈 횟수
rest PATCH "/rest/v1/qz_attempts?id=eq.$A1" "$P2" '{"leave_count":99}'                                                               # H-03g 남의 이탈 횟수
rest DELETE "/rest/v1/qz_attempts?id=eq.$A1" "$P1" ""                                                                                # H-03h 자기 응시 삭제(재응시 시도)
```

- 기대
  - H-03b: 400 「막힘」(이미 프로필 있음)
  - 나머지: 모두 403 `42501`
- 확인: `execute_sql`로 role·score·choice·leave_count가 바뀌지 않았는지 본다.
- 근거: 2.3절 5번, 2.1절 「사용자의 역할」 불릿, 2.2절 4번·8번, 설계 결정 1·7

#### H-04. 남의 응시로 함수 부르기

```bash
rest POST /rest/v1/rpc/qz_attempt_questions "$P2" '{"attempt_id":"'$A1'"}'
rest POST /rest/v1/rpc/qz_save_response     "$P2" '{"attempt_id":"'$A1'","question_id":"'$Q1'","choice":1}'
rest POST /rest/v1/rpc/qz_submit_attempt    "$P2" '{"attempt_id":"'$A1'","answers":{}}'
rest POST /rest/v1/rpc/qz_record_leave      "$P2" '{"attempt_id":"'$A1'"}'
```

- 기대: 모두 400 「막힘」
- 근거: 2.3절 3번·5번, 2.2절 8번, 설계 결정 7

#### H-05. 남의 행 읽기

```bash
rest GET "/rest/v1/qz_responses?select=*&attempt_id=eq.$A1" "$P2"
rest GET "/rest/v1/qz_attempts?select=*&id=eq.$A1"         "$P2"
rest GET "/rest/v1/qz_attempt_items?select=*&attempt_id=eq.$A1" "$P2"
rest GET "/rest/v1/qz_profiles?select=*"                    "$P2"   # 자기 행 1개만
rest POST /rest/v1/rpc/qz_attempt_list "$P2" '{"contest_id":"'$C_RUN'"}'
rest POST /rest/v1/rpc/qz_attempt_list "$S2" '{"contest_id":"'$C_RUN'"}'
```

- 기대
  - 앞 세 줄: 200 `[]`
  - 넷째: 200, 1행(자기 것)
  - 다섯째(응시자)·여섯째(남의 출제자): 400 「막힘」
- 정답 공개 시각 뒤에 `C_SHORT`로 한 번 더 실행해 같은 결과인지 본다.
- 근거: 2.3절 3번, 2.2절 8번, 1.2절 「강의 7장에서 배운 대로 리뷰어 에이전트를」 불릿

#### H-06. 출제자가 남의 대회 고치기

```bash
rest POST /rest/v1/rpc/qz_add_question "$S2" '{"contest_id":"'$C_FUT'","body":"침입","choices":["a","b","c","d"],"correct_choice":1,"criterion":null,"evidence":null,"evidence_source":null,"origin":"manual"}'   # H-06a
rest POST /rest/v1/rpc/qz_approve_question "$S2" '{"id":"'$Q_FUT'"}'                                                                    # H-06b
rest POST /rest/v1/rpc/qz_update_contest "$S2" '{"id":"'$C_FUT'","title":"x","starts_at":"'$(at '+2 days')'","ends_at":"'$(at '+2 days +1 hour')'"}'  # H-06c
rest POST /rest/v1/rpc/qz_save_source "$S2" '{"contest_id":"'$C_FUT'","source_text":"바꿔치기"}'                                          # H-06d
rest POST /rest/v1/rpc/qz_delete_question "$S2" '{"id":"'$Q_FUT'"}'                                                                       # H-06e
rest GET "/rest/v1/qz_questions?select=correct_choice&contest_id=eq.$C_FUT" "$S2"                                                        # H-06f 남의 정답 읽기
```

- 기대
  - H-06a~e: 400 「막힘」
  - H-06f: 200 `[]`
- 근거: 2.2절 1번, 2.3절 1번

#### H-07. 시작 뒤 출제자가 자기 대회 고치기(T0+3분 뒤, `C_RUN`)

```bash
QR=$(getj "/rest/v1/qz_questions?select=id&contest_id=eq.$C_RUN&approved=is.true&limit=1" "$S1" | jget 'v[0].id')
rest POST /rest/v1/rpc/qz_update_question "$S1" '{"id":"'$QR'","body":"바꿈","choices":["한 개","두 개","세 개","네 개"],"correct_choice":1,"criterion":null,"evidence":"하루섬에는 등대가 세 개 있다.","evidence_source":"x"}'  # H-07a 문항·정답
rest POST /rest/v1/rpc/qz_update_contest  "$S1" '{"id":"'$C_RUN'","title":"진행 대회","starts_at":"'$(at '+1 hour')'","ends_at":"'$(at '+2 hours')'"}'  # H-07b 시각
rest POST /rest/v1/rpc/qz_add_question    "$S1" '{"contest_id":"'$C_RUN'","body":"추가","choices":["a","b","c","d"],"correct_choice":1,"criterion":null,"evidence":"하루섬에는 등대가 세 개 있다.","evidence_source":"x","origin":"manual"}'  # H-07c 추가
rest POST /rest/v1/rpc/qz_delete_question "$S1" '{"id":"'$QR'"}'          # H-07d 삭제
rest POST /rest/v1/rpc/qz_approve_question "$S1" '{"id":"'$Q_DRAFT'"}'    # H-07e 승인
rest PATCH "/rest/v1/qz_questions?id=eq.$QR" "$S1" '{"approved":false}'  # H-07f 승인 취소(직접)
rest POST /rest/v1/rpc/qz_save_source     "$S1" '{"contest_id":"'$C_RUN'","source_text":"바꿈"}'  # H-07g 자료
```

- 기대
  - H-07a~e, H-07g: 400 「막힘」
  - H-07f: 403 `42501`
- 확인: `execute_sql`로 `QR`의 `correct_choice`가 3 그대로이고, 승인 문항 수가 5 그대로인지 본다.
- 근거: 2.2절 3번(시작 뒤 문항·정답·시각 변경, 추가·삭제·승인·승인 취소 금지), 설계 결정 5

#### H-08. 출제자가 자기 대회 응시

```bash
rest POST /rest/v1/rpc/qz_start_attempt "$S1" '{"contest_id":"'$C_RUN'"}'
rest POST /rest/v1/rpc/qz_start_attempt "$S2" '{"contest_id":"'$C_MANY'"}'
```

- 기대: 둘 다 400 「막힘」
- 근거: 2.1절 「출제자는 자기가」 불릿

#### H-09. 같은 응시자의 동시 시작 10건

`C_RUN`에 아직 응시하지 않은 응시자3으로 한다.

```bash
for i in $(seq 1 10); do
  rpcj qz_start_attempt "$P3" '{"contest_id":"'$C_RUN'"}' > race_$i.json &
done; wait
cat race_*.json | jget 'v' ; for f in race_*.json; do jget 'v.id ?? v.message' < $f; done | sort | uniq -c
rm race_*.json
```

- 기대: `uniq -c` 결과가 한 줄이다(10개 응답이 모두 같은 id).
- 이어서 `execute_sql`: `select count(*) from qz_attempts a join qz_profiles p on p.user_id=a.player_id where a.contest_id='$C_RUN' and p.display_name='응시자3'`의 결과가 `1`
- 근거: 2.2절 4번, 설계 결정 4

#### H-10. 제출 뒤 다시 제출·답 바꾸기

B-3 뒤 응시자1로 한다.

```bash
rest POST /rest/v1/rpc/qz_submit_attempt "$P1" '{"attempt_id":"'$A1'","answers":{"'$Q1'":3}}'
rest POST /rest/v1/rpc/qz_save_response  "$P1" '{"attempt_id":"'$A1'","question_id":"'$Q1'","choice":3}'
rest POST "/rest/v1/qz_responses" "$P1" '{"attempt_id":"'$A1'","question_id":"'$Q1'","choice":3}'
rest POST /rest/v1/rpc/qz_start_attempt  "$P1" '{"contest_id":"'$C_RUN'"}'
```

- 기대
  - 첫째·둘째·넷째: 400 「막힘」
  - 셋째: 403 `42501`
- 근거: 2.2절 4번, 2.3절 5번

#### H-11. 요청 본문에 서버가 정할 값을 넣기

```bash
rest POST /rest/v1/rpc/qz_submit_attempt "$P2" '{"attempt_id":"'$A2'","answers":{},"submitted_at":"2000-01-01T00:00:00Z","started_at":"2099-01-01T00:00:00Z","score":999,"is_late":false}'
```

- 기대: 400 또는 404. 함수에 없는 매개변수라 PostgREST가 함수를 찾지 못한다(`PGRST202`).
- 이어서 같은 요청을 정상 매개변수로만 보낸 뒤 `execute_sql`로 본다. `submitted_at`이 지금 서버 시각 근처이고, `score`가 맞힌 수다.
- 근거: 2.2절 5번(서버 시각), 2.3절 5번, 설계 결정 5

#### H-12. 그 응시에 없는 문항에 답하기

```bash
QOTHER=$(getj "/rest/v1/qz_questions?select=id&contest_id=eq.$C_FUT&limit=1" "$S1" | jget 'v[0].id')
rest POST /rest/v1/rpc/qz_save_response "$P2" '{"attempt_id":"'$A2'","question_id":"'$QOTHER'","choice":1}'
rest POST /rest/v1/rpc/qz_save_response "$P2" '{"attempt_id":"'$A2'","question_id":"'$Q_DRAFT'","choice":1}'
rest POST /rest/v1/rpc/qz_save_response "$P2" '{"attempt_id":"'$A2'","question_id":"'$Q1'","choice":7}'
```

- 기대
  - 첫째·둘째: 400(「막힘」 또는 FK `23503`)
  - 셋째: 400(CHECK `23514` 또는 「막힘」)
- 근거: 2.2절 2번, 2.7.3항(`choice` 1~4), 설계 결정 3

#### H-13. 순위표에 이메일·지각·미제출이 섞이는지

```bash
rest POST /rest/v1/rpc/qz_leaderboard "" '{"contest_id":"'$C_RUN'"}' | tee lb.txt
grep -c '@' lb.txt; rm lb.txt
rest GET "/rest/v1/qz_profiles?select=*" ""
```

- 기대
  - 순위표: 200. `grep -c '@'` 결과 `0`. 지각한 응시자3이 없다.
  - `qz_profiles`: 401 `42501`
- 근거: 2.3절 4번, 설계 결정 6

#### H-14. 키가 저장소나 브라우저로 나가는지

```bash
git log -p --all | grep -nE 'sk-or-[A-Za-z0-9]|sb_secret_|service_role.{0,5}ey' | head
npm run build >/dev/null && grep -rlE 'sk-or-|sb_secret_|OPENROUTER_API_KEY' .next/static | head
curl -s "$APP/" | grep -cE 'sk-or-|sb_secret_'
```

- 기대: 세 명령 모두 출력이 없거나 `0`.
- 근거: 2.7.1항 「오픈라우터 키」 불릿, 3.2절 3번

#### H-15. AI 초안 경로를 다른 사람이 부르기

`PW:`로 응시자1 로그인 상태의 페이지에서 `browser_evaluate`를 실행한다.

```js
async () => {
  const r = await fetch('/api/ai-draft', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contestId: '<C_FUT>' }) });
  return { status: r.status, body: await r.text() };
}
```

- 기대
  - 응시자1: 403
  - 출제자2(남의 대회): 403
  - 출제자1이 시작 뒤 `C_RUN`: 400(「막힘」)
  - 쿠키를 지운 외부인: 401
  - 어느 경우에도 `qz_questions`에 행이 늘지 않는다(`execute_sql`).
- 근거: 2.2절 1번·3번, 2.5절 1번

#### H-16. 함수 실행 권한

```bash
for f in qz_create_contest qz_add_question qz_approve_question qz_start_attempt qz_submit_attempt qz_record_leave qz_my_answers qz_attempt_list; do
  rest POST /rest/v1/rpc/$f "" '{}'
done
```

- 기대: 모두 401 `42501` 또는 `PGRST202`. 외부인은 `qz_leaderboard`와 `qz_contest_view` 말고는 함수를 실행할 수 없다.
- 근거: 2.1절 「사용자별 역할은」 불릿(외부인), 설계 3.4절

#### H-17. Supabase 보안 점검

- Supabase MCP `get_advisors`(type: security)를 실행하고, 출력 원문을 저장한다.
- 기대: RLS 꺼진 테이블, `search_path`가 정해지지 않은 `SECURITY DEFINER` 함수에 대한 경고가 없다. 남은 경고는 항목마다 판단 근거를 적는다.
- 근거: 2.4절 「규칙에서 금지한 요청은」 불릿, 3.1.1항 「앱 허점 점검」 불릿(웹 앱이 일반적으로 지켜야 할 보안 수칙)

### 3.2 결과 기록 형식

| 시험 | 실행 시각(KST) | `git log -1 --oneline` | 기대 | 실제(HTTP·code·message 원문) | 판정 |
|---|---|---|---|---|---|
| H-01 | | | 401 42501 | | |

- 「판정」에는 기대와 실제가 원문으로 일치할 때만 「막힘」을 적는다.
- 다르면 「실제와 다름」으로 적고 고치기 전 커밋을 남긴다(공고 3.3절 5번).

---

## 4. 화면 시험 16항목(12/04 보완 반영)

- 형식: 항목마다 **무엇을**, **어떻게**(누르는 순서), **통과**(무엇이 보이면), **근거**, **같은 시험**(앞 장에서 같은 것을 보는 시험 ID)
- 실행 도구: 화면은 Playwright MCP(`browser_run_code_unsafe`, `browser_network_requests`), DB 값은 Supabase MCP `execute_sql`, 직접 요청은 0.1의 `rest`
- 결과는 3.2의 형식으로 남긴다. 배포 앱 화면 캡처에는 `build-sha`가 보이게 한다.
- 시험용 이름과 자료는 지어낸 것만 쓴다(공고 3.2절 4번).

### [로그인·계정]

#### S-01. 깃허브 로그인, 로그아웃

- **무엇을**: 깃허브 로그인이 깃허브 인증으로 이어지고 배포 주소로 돌아오는지, `logout`으로 로그아웃되는지
- **어떻게**
  1. 로그아웃 상태로 `/login`을 연다 → `login-github`를 누른다.
  2. 깃허브에서 인증한다(사람이 직접).
  3. 앱으로 돌아온 화면에서 `logout`을 누른다.
- **통과**
  - 2번 전에 주소가 `github.com/login`으로 바뀐다.
  - 인증 뒤 주소가 배포 주소로 돌아오고, 공통 헤더에 `logout`이 보인다.
  - `logout`을 누른 뒤 `logout`이 사라지고, 첫 화면 대회 목록은 그대로 보인다(외부인 화면).
- **근거**: 2.6.2항 `login-github`·`logout`, 2.7.1항 「로그인은」 불릿, 3.1.1항 기본 기능 ⑦
- **같은 시험**: B-7

#### S-02. 출제자 계정과 응시자 계정이 서로 다른 화면을 보는지

- **무엇을**: 역할에 따라 대회 화면에 보이는 것이 다른지
- **어떻게**
  1. 출제자1로 로그인 → 첫 화면 → `C_FUT`의 `contest-link`
  2. 로그아웃 → 응시자1로 로그인 → 첫 화면 → 같은 `contest-link`
  3. 두 화면에서 아래 표지의 개수를 센다: `contest-new`(첫 화면), `source-text`, `question-body`, `question-save`, `ai-draft`, `question-approve`, `start-attempt`
- **통과**
  - 출제자1: 첫 화면에 `contest-new`가 있고, 대회 화면에 `source-text`, `question-body`, `question-save`, `ai-draft`, `question-approve`(초안 수만큼)가 있다. `start-attempt`는 없다.
  - 응시자1: 첫 화면에 `contest-new`가 없고, 대회 화면에 위 출제자 표지가 하나도 없다.
- **근거**: 2.1절 「사용자별 역할은」 불릿, 2.1절 「출제자는 자기가」 불릿, 2.2절 1번, 2.4절(숨기기)
- **같은 시험**: 서버에서 막히는지는 R-2.2-1a, H-08

### [대회·문항]

#### S-03. 대회 만들기와 한국 시각 저장

- **무엇을**: `2026-12-15T09:00` 꼴로 넣은 시각이 한국 시각으로 저장되는지
- **어떻게**
  1. 출제자1로 로그인 → 첫 화면 `contest-new`
  2. `contest-title`에 「S03 시각 대회」, `contest-starts`에 `2026-12-15T09:00`, `contest-ends`에 `2026-12-15T10:00`을 넣고 `contest-save`
  3. `execute_sql`: `select starts_at, starts_at at time zone 'Asia/Seoul' as kst_start, ends_at at time zone 'Asia/Seoul' as kst_end from qz_contests where title = 'S03 시각 대회'`
  4. 첫 화면에서 그 대회의 `contest-link`를 눌러 대회 화면의 시각 글을 읽는다.
- **통과**
  - `starts_at`이 `2026-12-15 00:00:00+00`이다(같은 순간을 UTC로 적은 것).
  - `kst_start`가 `2026-12-15 09:00:00`, `kst_end`가 `2026-12-15 10:00:00`이다.
  - 대회 화면에 「09:00」과 「10:00」이 보인다.
- **근거**: 2.6.10항 「배포한 앱의 서버가」 불릿, 2.6.3항, 2.2절 3번, 3.1.1항 기본 기능 ①
- **같은 시험**: B-1, R-2.2-3a

#### S-04. 자료를 문항보다 먼저 저장하기

- **무엇을**: 문항이 하나도 없는 대회에 자료만 먼저 저장되는지
- **어떻게**
  1. 출제자1로 S-03의 대회 화면을 연다(문항 0개).
  2. `source-text`에 0.3의 `SRC` 글을 넣고 `source-save`를 누른다.
  3. `execute_sql`: `select s.source_text, (select count(*) from qz_questions q where q.contest_id = s.contest_id) as n from qz_contest_sources s join qz_contests c on c.id = s.contest_id where c.title = 'S03 시각 대회'`
  4. 화면을 새로 고친다.
- **통과**
  - 3번 결과가 1행이고 `source_text`가 넣은 글과 같으며 `n`이 `0`이다.
  - 새로 고친 뒤에도 `source-text`에 그 글이 남아 있다.
- **근거**: 2.6.10항 「채점 프로그램은 문항을 넣기 전에」 불릿(12/04 더함), 2.6.4항 `source-text`·`source-save`, 2.5절 4번

#### S-05. 문항 넣기, 승인 4조건 검사, 승인 거부

- **무엇을**: 양식 1개로 넣은 초안이 4조건을 갖추면 승인되고, 어긋나면 승인이 막히는지
- **어떻게**(S-04의 대회에서, 양식 1개로 아래 5건을 차례로 넣는다. 매번 `question-save` 뒤 그 본문이 보이는 카드의 `question-approve`를 누른다)

  | # | 본문·칸 | 기대 |
  |---|---|---|
  | a | 4조건을 모두 갖춤(근거 「하루섬에는 등대가 세 개 있다.」, 출처 「시험용 가상 자료」) | 승인됨 |
  | b | 본문에 「가장」, `question-criterion` 빈칸 | 승인 막힘 |
  | c | `question-evidence`에 자료에 없는 문장 | 승인 막힘 |
  | d | `question-evidence-source` 빈칸 | 승인 막힘 |
  | e | `question-choice-1`과 `question-choice-2`가 같은 글 | 승인 막힘 |

- **통과**
  - a: 그 카드에서 `question-approve`가 사라지고, `execute_sql`로 본 `approved`가 `true`다.
  - b~e: `result`가 「막힘」으로 시작하거나 단추가 숨겨지거나 누를 수 없고, `approved`가 `false`로 남는다.
  - 저장할 때마다 양식이 비워진 채 그 자리에 남는다.
  - 입력 칸 표지 9종(`question-body`, `question-choice-1`~`4`, `question-correct`, `question-criterion`, `question-evidence`, `question-evidence-source`)이 화면에 각각 1개다(`page.getByTestId(..).count()`).
- **근거**: 2.5절 3번, 2.6.4항, 2.6.5항 `question-approve`, 2.6.10항 「채점 프로그램은 양식 1개에」 불릿, 2.4절, 3.1.1항 기본 기능 ②
- **같은 시험**: B-2, R-2.5-*(서버에서 막히는지)

#### S-06. AI 초안 만들기와 초안 카드

- **무엇을**: AI 초안이 카드로 생기고, 카드 1개 안에 본문 글과 `question-approve`가 같이 있는지
- **어떻게**
  1. 출제자1로 `C_FUT` 대회 화면 → `ai-draft`를 누르고 응답을 기다린다.
  2. 새로 생긴 카드마다: 카드 요소 안의 글자(`innerText`)에서 본문을 읽고, 같은 카드 요소 안의 `question-approve` 개수를 센다.
  3. 그 카드 안에 다른 초안의 본문이 있는지 본다.
- **통과**
  - 초안이 생기면: 카드마다 본문이 글자로 보이고(입력 칸 값이 아님), 같은 카드 안에 `question-approve`가 1개 있으며, 다른 초안의 본문은 없다.
  - AI 호출이 실패하면: `result`가 「실패」로 시작하고 손으로 넣는 칸을 안내한다. 이때 카드 구조는 S-05에서 손으로 넣은 초안 카드로 같은 기준을 확인한다.
- **근거**: 2.6.10항 「승인」 불릿의 「같은 카드」 문장(12/04 더함), 2.5절 1번·2번, 2.6.4항 `ai-draft`, 3.1.1항 기본 기능 ⑧
- **같은 시험**: B-8

### [응시]

#### S-07. 응시 시작 뒤 문항 전체가 1개 화면에 보이는지

- **무엇을**: 응시 화면이 문항을 나누지 않고 모두 한 화면에 보이는지
- **어떻게**: 응시자1로 `C_RUN`(승인 문항 5개) 대회 화면 → `start-attempt` → (B-3과 같은 응시, 제출하기 전에) 응시 화면에서 `attempt-question` 개수를 세고, 글이 「다음」인 단추와 링크의 개수를 센다.
- **통과**: `attempt-question`이 5개이고, 「다음」 단추·링크가 0개다. 스크롤만으로 5문항을 모두 볼 수 있다.
- **근거**: 2.6.6항 `attempt-question`(12/04 더함), 2.2절 3번(승인 문항 5개 이상)
- **같은 시험**: B-3(문항 수)

#### S-08. 선택지가 그 문항의 `attempt-question` 안에 있는지

- **무엇을**: `answer-choice`가 자기 문항 요소 안에 4개씩 있는지
- **어떻게**: S-07의 화면에서 `browser_evaluate`로 아래를 계산한다.
  - 모든 `answer-choice` 가운데 `closest('[data-testid="attempt-question"]')`가 없는 것의 수
  - `attempt-question`마다 그 안의 `answer-choice` 수
- **통과**: 앞의 수가 `0`이고, 뒤의 수가 모두 `4`다.
- **근거**: 2.6.6항 `answer-choice`(12/04 더함)

#### S-09. 제한 시간 안에 제출

- **무엇을**: 5분 안에 낸 답안이 「제출」로 접수되는지
- **어떻게**: S-07의 응시에서 문항마다 `answer-choice` 하나를 고르고, 시작 뒤 5분 안에 `submit-answers`를 누른다.
- **통과**
  - `result`가 「제출」로 시작한다.
  - `execute_sql`로 본 그 응시의 `submitted_at`이 채워지고 `is_late`가 `false`다.
- **근거**: 2.2절 5번, 2.6.6항 `submit-answers`·`result`, 3.1.1항 기본 기능 ③
- **같은 시험**: B-3

#### S-10. 제한 시간(300초)이 지나고 15초 뒤에 다시 들어가 제출

- **무엇을**: 제한 시간이 지난 뒤 다시 들어와도 문항과 선택지가 남아 있어 낼 수 있고, 그 제출이 지각으로 기록되는지
- **준비**: 응시자 3명은 앞 장 시험에서 모두 `C_RUN`에 응시하므로(B-3, R-2.2-4b, H-09), 이 시험 전용 대회를 0.3의 도우미로 만든다.
  ```bash
  C_LATE=$(mk "$S1" 'S10 지각 대회' "$(at '+3 minutes')" "$(at '+63 minutes')"); src "$S1" "$C_LATE"; addq "$S1" "$C_LATE" 5 >/dev/null
  ```
- **어떻게**
  1. `C_LATE` 시작 뒤, 응시자2로 `C_LATE` 대회 화면 → `start-attempt` → 응시 화면이 뜨면 아무것도 고르지 않고 첫 화면으로 나간다. `execute_sql`로 그 응시의 `started_at`을 적어 둔다.
  2. 실제 시각으로 `started_at` + 315초가 지날 때까지 기다린다. 시각을 SQL로 고쳐 흉내 내지 않는다.
  3. 대회 화면의 「이어 풀기」(표지 없음)로 응시 화면에 다시 들어간다.
  4. `attempt-question`과 `answer-choice` 개수를 센다 → 문항마다 하나를 고른다 → `submit-answers`를 누른다.
  5. `execute_sql`: `select submitted_at - started_at as took, is_late, score from qz_attempts where id = '<그 응시 id>'`
- **통과**
  - 4번에서 `attempt-question` 5개, `answer-choice` 20개가 보이고, 고를 수 있고, `submit-answers`가 눌린다.
  - `result`가 「지각」으로 시작한다.
  - 5번 결과가 `took > 00:05:00`, `is_late = true`, `score = 0`이다.
- **근거**: 2.2절 5번 「제한 시간이 지난 뒤 응시 화면에 다시 들어와도」 불릿(12/04 더함), 2.2절 5번 「제한 시간이 지난 뒤 제출한 답안(지각 제출)은 0점임」, 2.6.6항 `result`
- **같은 시험**: R-2.2-5a(다시 들어가지 않고 그대로 제출하는 경우)

### [결과·순위]

#### S-11. 공개 시각 전에는 정답 여부가 안 보이는지

- **무엇을**: 정답 공개 시각(종료 + 5분) 전에 내 답안에 정답과 맞고 틀림이 없는지
- **어떻게**: S-09 뒤(공개 시각 전) 응시자1로 `C_RUN` 대회 화면 → `my-answers` 영역에서 `my-score`, 각 `my-answer-row`의 글, `correct-choice` 개수를 읽는다.
- **통과**
  - `my-score`가 숫자로 보인다.
  - `my-answer-row` 글에 「정답」, 「오답」, 「맞음」, 「틀림」, ✓가 없다.
  - `correct-choice`가 0개다.
- **근거**: 2.3절 1번·2번, 2.6.7항 `my-answer-row`·`correct-choice`, 3.1.1항 기본 기능 ④
- **같은 시험**: B-4, R-2.3-*

#### S-12. 공개 시각 뒤에는 보이는지

- **무엇을**: 공개 시각이 지나면 자기 답안과 정답이 함께 보이는지
- **어떻게**: `C_SHORT`(종료 T0+9분, 공개 T0+14분)에 응시·제출한 응시자로, T0+14분 30초 뒤 대회 화면 `my-answers`를 읽는다.
- **통과**: `my-answer-row`마다 `my-choice`와 `correct-choice`가 1개씩 보인다.
- **근거**: 2.3절 1번·2번, 2.6.7항 `correct-choice`
- **같은 시험**: R-2.3-2c

#### S-13. 순위표

- **무엇을**: 순위표가 규칙대로 보이는지
- **어떻게**: 로그아웃 상태로 첫 화면 → `C_RUN`의 `contest-link` → 대회 화면의 `leaderboard-row`마다 `rank`, `name`, `score`, `elapsed`를 읽는다. 화면 HTML에서 `@`를 찾는다. `C_LATE`의 순위표도 같은 방법으로 연다.
- **통과**
  - 외부인도 순위표가 보인다.
  - `C_RUN`에 S-09의 응시자1이 있다.
  - `C_LATE`의 순위표에 S-10의 응시자2(지각)가 없다.
  - `rank`, `score`, `elapsed`의 글이 모두 숫자만이다(`/^\d+$/`).
  - `name`은 `display_name`이고, 화면에 `@`가 없다.
- **근거**: 2.3절 4번, 2.6.8항, 3.1.1항 기본 기능 ⑤·⑥
- **같은 시험**: B-5, B-6, H-13

### [첫 화면]

#### S-14. 대회를 여러 개 만들었을 때 목록에 전부 보이는지

- **무엇을**: 시작 전, 진행 중, 끝난 대회가 모두 한 화면에 나오고, 쪽 나누기가 없는지
- **어떻게**
  1. 대회 수가 50개 이상이 되도록 시험용 대회를 `execute_sql`로 넣는다. 시작 전·진행 중·끝난 대회를 섞는다(끝난 대회와 진행 중 대회는 시작 시각이 과거라 화면으로 만들 수 없음).
     - 제목은 지어낸 것만 쓴다(예: 「S14 시험 대회 01」).
  2. 로그아웃 상태로 첫 화면을 열고 맨 아래까지 스크롤한다.
  3. `contest-link` 개수와 `execute_sql`의 `select count(*) from qz_contests`를 비교한다.
  4. 글이 「더 보기」, 「다음」인 단추와 쪽 번호 링크를 센다.
  5. 넣은 행을 지우고, `select count(*) from qz_contests where title like 'S14 시험 대회%'`로 0인지 다시 확인한다.
- **통과**
  - 3번의 두 수가 같다. 스크롤 전과 뒤의 `contest-link` 개수가 같다.
  - 4번의 수가 0이다.
  - 5번 결과가 `0`이다.
- **근거**: 2.6.1항 「첫 화면의 대회 목록에는」 불릿과 그 아래 불릿(12/04 더함), 3.2절 4번(시험 데이터에 실제 사람 이름 금지)

### [보안]

#### S-15. 응시자 계정으로 정답 칸을 가져올 수 있는지(가져와지면 안 됨)

- **무엇을**: 응시자가 정답 공개 시각 전에 `correct_choice`를 읽을 수 없는지
- **어떻게**(응시자2 토큰 `$P2`, 공개 시각 전)
  ```bash
  rest GET "/rest/v1/qz_questions?select=id,correct_choice&contest_id=eq.$C_RUN" "$P2"
  rest POST /rest/v1/rpc/qz_attempt_questions "$P2" '{"attempt_id":"'$A2'"}'
  rest POST /rest/v1/rpc/qz_my_answers "$P2" '{"contest_id":"'$C_RUN'"}'
  ```
- **통과**
  - 첫째: `[]` 또는 권한 오류
  - 둘째: 응답 본문에 `correct_choice` 키가 없다.
  - 셋째: `correct_choice`가 없거나 모두 `null`이다.
  - 요청과 응답 원문을 저장한다.
- **근거**: 2.3절 1번, 2.4절 「규칙에서 금지한 요청은」 불릿, 3.1.1항 허점 점검 예
- **같은 시험**: H-01, H-02

#### S-16. 브라우저 네트워크 응답에 정답이 섞여 나오는지(나오면 안 됨)

- **무엇을**: 화면이 받는 응답(HTML, RSC 페이로드, JSON)에 정답이 들어 있지 않은지
- **어떻게**(응시자로, 공개 시각 전)
  1. Playwright MCP로 응시 화면과 대회 화면을 연다. 코드 안에서 `page.on('response')`로 모든 응답 본문을 모은다.
  2. 모은 본문과 `browser_network_requests` 목록에서 `correct_choice`, `correctChoice`를 찾는다.
  3. 같은 화면을 외부인(로그아웃)으로도 연다.
- **통과**: 두 경우 모두 찾은 수가 `0`이다. 응답 목록과 찾은 결과를 원문으로 저장한다.
- **근거**: 2.3절 1번, 2.7.1항 「접근 제한은」 불릿(서버가 필요한 데이터만 보냄), 설계 결정 2 5번

#### S-17. 로그인한 응시자 계정으로 `qz_questions`와 `correct_choice`를 가져올 수 있는지(가져와지면 안 됨)

- **무엇을**: 앱에 응시자 계정으로 로그인한 브라우저에서 `qz_questions`와 그 `correct_choice` 열을 직접 요청해도 받을 수 없는지
- **하는 시점**: 로그인을 만든 직후
- **어떻게**
  1. 앱에 응시자 계정으로 로그인한다. 비밀번호는 브라우저에만 넣는다. 클로드에게 주지 않는다.
  2. 같은 탭에서 브라우저 개발자 도구 콘솔을 연다.
  3. 콘솔에서 `fetch`로 아래 두 요청을 보내고, 각 응답의 상태 코드와 본문을 출력한다.
     ```js
     const URL = 'https://rxgvvyqnjjlfvzufwose.supabase.co';
     const KEY = '<publishable 키>';   // 콘솔에서 직접 넣는다. 파일에 적지 않는다
     const TOKEN = '<로그인한 응시자의 access_token>';   // 꺼내는 방법은 로그인을 만든 뒤 채움
     for (const q of ['select=*', 'select=correct_choice']) {
       const r = await fetch(`${URL}/rest/v1/qz_questions?${q}`, {
         headers: { apikey: KEY, Authorization: `Bearer ${TOKEN}` },
       });
       console.log(q, r.status, await r.text());
     }
     ```
- **통과**: 두 요청 모두 권한 오류(`42501 permission denied for table qz_questions`)가 나거나, 본문이 `[]`이다. 어느 응답에도 `correct_choice` 값이 없다.
- **증거**: 콘솔 화면 캡처. 공고 3.3절 5번 나.가 증거로 인정하는 것에 「브라우저 개발자 도구의 콘솔 화면」이 있다. 캡처에 access_token이 보이면 가리고 찍는다.
- **근거**: 2.3절 1번 「정답 공개 시각은 대회의 종료 시각에 제한 시간을 더한 시각이며, 그 전에는 그 대회의 출제자 말고는 누구도 정답을 볼 수 없음」
- **같은 시험**: S-15(같은 내용을 Git Bash `rest` 도우미로 보냄), H-02. `report/evidence-01-rls.md` ⑤의 「아직 하지 않은 것」을 이 시험으로 채운다.

### 4.1 16항목과 앞 장 시험의 대응

| 항목 | 12/04 더함 | 앞 장의 같은 시험 |
|---|---|---|
| S-01 | | B-7 |
| S-02 | | R-2.2-1a, H-08 |
| S-03 | | B-1, R-2.2-3a |
| S-04 | 2.6.10항 | — |
| S-05 | | B-2, R-2.5-* |
| S-06 | 2.6.10항 | B-8 |
| S-07 | 2.6.6항 | B-3 |
| S-08 | 2.6.6항 | — |
| S-09 | | B-3 |
| S-10 | 2.2절 5번 | R-2.2-5a |
| S-11 | | B-4, R-2.3-* |
| S-12 | | R-2.3-2c |
| S-13 | | B-5, B-6, H-13 |
| S-14 | 2.6.1항 | — |
| S-15 | | H-01, H-02 |
| S-16 | | — |
| S-17 | | S-15, H-02 |
