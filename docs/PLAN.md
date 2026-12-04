<!-- 작성일시: 2026-12-03 19:56 (KST) -->
<!-- 2026-12-05 갱신: 12/04 보완 공고 반영 -->

# 구현 계획

- 바탕 문서: `docs/DESIGN.md`(이하 「설계」), `docs/PRD.md`, `docs/기말 과제 공고 261126.md`(이하 「공고」)
- 12/04 보완 공고: `docs/기말 과제 공고 261204.pdf`. 나머지 내용은 11/27 공고와 같음 (12/04 공고 머리말). 절·항 번호는 두 공고가 같다.
- 근거 표기: 공고의 절·항과 번호. 설계의 결정 번호는 「설계 결정 N」으로 적는다.
- 이 문서는 만들 순서와 끝 기준만 적는다. 언제 할지(날짜)는 적지 않는다.

## 화면 목록과 표지

- 표지는 공고 2.6.11항 점검 코드의 `ALL` 목록(45개)에 있는 이름만 쓴다(2.6절, CLAUDE.md 「절대 지킬 것」).
- 화면은 설계 2장 「화면 배치 결정」을 따른다.

| 화면 | 경로 | 이 화면에 두는 표지 | 근거 |
|---|---|---|---|
| 공통 바닥글 | 모든 화면 | `build-sha`, `submitter` | 2.6.9항 |
| 공통 헤더 | 로그인한 상태의 모든 화면 | `logout` | 2.6.2항, 설계 2장 |
| S1 첫 화면 | `/` | `contest-link`(대회마다 1개), `contest-new`(출제자에게만) | 2.6.1항, 2.6.3항, 2.6.6항 |
| S2 로그인 화면 | `/login` | `login-email`, `login-password`, `login-submit`, `login-github` | 2.6.1항, 2.6.2항 |
| 첫 로그인 뒤 역할 선택 화면 | `/onboarding` | (표지 없음) | 2.1절 「사용자의 역할」 불릿(「첫 로그인 뒤 화면에서 선택하기」) |
| S3 대회 개최 화면 | `/contests/new` | `contest-title`, `contest-starts`, `contest-ends`, `contest-save` | 2.6.3항, 2.6.10항 |
| S4 대회 화면 | `/contests/[id]` | 아래 S4 표 | 2.6.1항 |
| S5 응시 화면 | `/contests/[id]/attempt` | `attempt-question`(문항마다 1개), `answer-choice`(각 `attempt-question` 안에 4개), `submit-answers`, `result` | 2.6.6항 |

S4 대회 화면의 표지(누구에게 보이는지까지)

| 영역 | 보는 사람 | 표지 | 근거 |
|---|---|---|---|
| 자료 | 그 대회의 출제자 | `source-text`, `source-save` | 2.6.4항, 2.6.10항, 설계 결정 11 |
| AI 초안 | 그 대회의 출제자 | `ai-draft` | 2.6.4항 |
| 문항 넣기 양식(화면에 1개) | 그 대회의 출제자 | `question-body`, `question-choice-1`, `question-choice-2`, `question-choice-3`, `question-choice-4`, `question-correct`, `question-criterion`, `question-evidence`, `question-evidence-source`, `question-save` | 2.6.4항, 2.6.5항, 2.6.10항, 설계 결정 11 |
| 초안 카드(문항마다 1개) | 그 대회의 출제자 | `question-approve`(승인 안 한 초안의 카드에만) | 2.6.5항, 2.6.10항 |
| 응시 시작 | 응시자 | `start-attempt`(미제출 응시가 없을 때만) | 2.6.6항 |
| 응시 목록 | 그 대회의 출제자 | `leave-count`(응시마다 1개) | 2.6.1항, 2.6.6항 |
| 내 답안 | 제출한 응시자 | `my-answers`, `my-score`, `my-answer-row`, `my-choice`, `correct-choice`(공개 뒤에만) | 2.6.7항 |
| 순위표 | 모두(외부인 포함) | `leaderboard-row`, 그 안의 `rank`, `name`, `score`, `elapsed` | 2.6.8항 |
| 결과 안내 | 모두 | `result` | 2.6.6항, 설계 2장 |

- 두지 않는 표지: `my-answers-link`, `leaderboard-link`. 내 답안과 순위표를 대회 화면에 두므로 두지 않는다. 공고는 이 둘을 「대회 화면에 없으면」 두는 것으로 정했다(2.6.7항, 2.6.8항, 설계 2장).

## 만들 순서

앞 단계가 끝나야 뒤 단계를 시험할 수 있는 순서다.

| 단계 | 먼저 끝나야 할 단계 | 까닭 |
|---|---|---|
| 1. 프로젝트와 첫 배포 | 없음 | 배포 주소가 있어야 이후 모든 시험을 배포 앱에서 한다 |
| 2. DB | 1 | 화면이 읽고 쓸 테이블과 함수의 바탕 |
| 3. 로그인과 역할 | 1, 2 | 출제자·응시자 계정이 있어야 대회·응시를 시험한다 |
| 4. 대회 개최와 대회 목록 | 3 | 출제자 계정으로 대회를 만든다 |
| 5. 문항 등록과 승인 | 4 | 대회가 있어야 문항을 넣는다 |
| 6. AI 초안 | 5 | 초안 저장과 카드 표시는 5의 것을 쓴다 |
| 7. 응시 시작과 응시 화면 | 5 | 승인 문항 5개 이상이 있어야 응시를 시작한다 |
| 8. 제출과 지각 | 7 | 응시가 있어야 제출한다 |
| 9. 내 답안 | 8 | 제출한 응시가 있어야 보인다 |
| 10. 순위표 | 8 | 제출한 응시가 있어야 순위가 나온다 |
| 11. 화면 이탈 횟수 | 7 | 응시 화면이 있어야 이탈을 센다 |
| 12. 허점 막기 | 1~11 | 모든 기능이 있어야 막혔는지 본다(3.1.1항 「관련된 기본 기능이 동작할 때만」) |

## 0. 모든 작업에 공통인 규칙

1. **한 작업 = 한 커밋 이상.** 작업이 끝나면 아래 적은 커밋 메시지로 바로 커밋한다. 커밋을 합치거나 이력을 덮어쓰지 않는다(CLAUDE.md 「커밋」, 공고 4.1절 1번).
   - 커밋 메시지 끝에는 Co-Authored-By 줄이 붙을 수 있다. 아래에는 첫 줄만 적는다.
2. **「끝났다」는 확인 결과로만 말한다.**
   - 「확인 방법」의 명령이나 요청을 실제로 실행하고, 그 원문 출력을 남긴다(CLAUDE.md 「보고 규칙」, 공고 3.3절 5번 나.).
   - 「막았다」는 실제로 보낸 요청과 그 응답을 함께 보일 때만 말한다.
3. **고치기 전에 커밋한다.** 확인에서 틀린 곳이 나오면 고치기 전 상태를 먼저 커밋하고, 그 출력을 저장한 뒤 고친다(공고 1.2절 「작업은 아래 순서로」 불릿 2~4번, 3.3절 5번).
4. **표지 점검.** 화면이 생긴 작업마다 그 화면에서 공고 2.6.11항 점검 코드를 실행한다. ②줄(오타 의심)이 「없음」인지 본다.
5. **키는 커밋하지 않는다.**
   - 키는 `.env.local`(git 제외)과 Vercel 환경 변수에만 둔다. `NEXT_PUBLIC_` 접두어를 붙이지 않는다(2.7.1항 「오픈라우터 키」 불릿, 3.2절 3번).
   - 채점용 계정 비밀번호도 저장소에 넣지 않는다.
6. **확인용 요청 도구.** 작업 2부터 `scripts/probe.mjs`를 쓴다.
   - publishable 키로 Supabase REST·RPC에 요청을 보내고, 요청과 응답 원문을 그대로 찍는다.
   - 계정 비밀번호는 실행할 때 환경 변수(`PROBE_SETTER1_PW` 등)로만 받는다.

## 1. 프로젝트 만들기와 Vercel 첫 배포, `build-sha`와 `submitter` 표지

- **할 일**
  - Next.js(App Router, TypeScript) 프로젝트를 만든다.
  - 깃허브 저장소를 Vercel에 연결해 Production 배포를 한다.
  - 모든 화면의 공통 바닥글에 `build-sha`와 `submitter`를 둔다(설계 2장).
- **만들 파일**
  - `package.json`, `tsconfig.json`, `next.config.ts` 등(`create-next-app`이 만드는 파일)
  - `src/app/layout.tsx`: 공통 헤더(이후 `logout` 자리)와 공통 바닥글
  - `src/components/Footer.tsx`
    - `data-testid="build-sha"`: `process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA`의 앞 7자리
    - `data-testid="submitter"`: `process.env.NEXT_PUBLIC_SUBMITTER`
  - `src/app/page.tsx`: 첫 화면(이 단계에서는 빈 대회 목록 자리)
  - `.env.example`: 변수 이름만 적는다. 값은 넣지 않는다.
  - `.gitignore`: `.env*.local` 포함 확인
- **확인 방법**
  1. `npm run build`가 오류 없이 끝난다(출력 원문 저장).
  2. 배포 주소를 로그인하지 않은 상태로 연다. `build-sha` 글이 `git rev-parse --short=7 HEAD` 출력과 같다(같은 터미널 출력과 화면 캡처).
  3. 같은 화면에서 `submitter`가 「1917 권정원」으로 보인다.
  4. 첫 화면에서 2.6.11항 점검 코드를 실행한다. ①줄에 `build-sha`, `submitter`가 있다.
- **끝 기준**
  - 로그인하지 않고 배포 주소를 열면 `build-sha`가 `git rev-parse --short=7 HEAD`와 같고, `submitter`가 「1917 권정원」이다.
- **근거**: 2.6.9항(`build-sha`, `submitter`, 「로그인하지 않은 첫 화면에도 보여야 함」), 2.7.1항 「강의 7장의 방식대로」 불릿, 4.1절 2번, 3.2절 12번
- **값**: `NEXT_PUBLIC_SUBMITTER=1917 권정원`(사용자 확인, 2026-12-03). 공고 3.2절 4번의 예외(제출자 자신의 학번과 이름)에 해당한다.
- **커밋 메시지**: `feat: Next.js 프로젝트 생성과 build-sha·submitter 바닥글`

## 2. DB 테이블과 제약, 정책

- **할 일**: 설계 3장의 테이블, 제약, 인덱스, 권한, RLS 정책, 트리거, RPC 함수의 뼈대를 마이그레이션으로 만든다. 함수 본문은 해당 작업(4~11)에서 채운다.
- **만들 파일**
  - `supabase/migrations/0001_tables.sql`: 테이블 7개, CHECK·UNIQUE·FK 제약, 인덱스
  - `supabase/migrations/0002_privileges_rls.sql`
    - `revoke all ... from anon, authenticated`
    - 필요한 SELECT만 `grant`
    - 모든 테이블 RLS 켜기와 SELECT 정책
  - `supabase/migrations/0003_triggers.sql`: `qz_lock_after_start`, `qz_check_approval`, `qz_lock_submitted`
  - `supabase/migrations/0004_functions_base.sql`: `qz_reveal_at`과 공통 검사 함수
  - `scripts/probe.mjs`: 확인용 요청 도구(0장 6번)
- **확인 방법**
  1. Supabase MCP `list_tables`: `qz_` 테이블 7개가 있고, 2.7.3항 열 이름이 철자 그대로 있다.
  2. Supabase MCP `execute_sql`
     - `select tablename, policyname, cmd, roles, qual from pg_policies where tablename like 'qz_%'` 출력이 설계 3.3절 표와 같다.
     - `select table_name, grantee, privilege_type from information_schema.role_table_grants where table_name like 'qz_%' and grantee in ('anon','authenticated')` 출력에 INSERT·UPDATE·DELETE가 없다.
  3. 제약 시험(`execute_sql`, 각 문장은 실패해야 한다)
     - 대회 길이 5분인 `qz_contests` 행 INSERT
     - `role = 'admin'`인 `qz_profiles` 행 INSERT
     - `choices` 3개인 `qz_questions` 행 INSERT
     - 같은 `(contest_id, player_id)` `qz_attempts` 두 번 INSERT
  4. `node scripts/probe.mjs anon-select-all`: publishable 키로 7개 테이블 각각에 GET을 보낸다.
     - `qz_contests`만 행을 돌려준다.
     - 나머지는 `[]` 또는 권한 오류를 돌려준다.
     - 요청과 응답 원문을 저장한다.
  5. Supabase MCP `get_advisors`(security): RLS 꺼진 테이블 경고가 없다.
- **끝 기준**
  - `qz_` 테이블 7개가 있고 2.7.3항의 열 이름이 철자 그대로다.
  - `anon`·`authenticated`에 INSERT·UPDATE·DELETE 권한이 없다.
  - publishable 키로 보낸 GET에 `qz_contests`만 행을 돌려준다.
- **근거**: 2.7.2항(「테이블 이름은 모두 `qz_`로 시작」, 「목록에 있는 테이블과 열의 이름은 그대로」, `role` 열 이동 금지), 2.7.3항, 2.4절 「규칙에서 금지한 요청은」 불릿, 2.7.1항 「접근 제한은」 불릿, 설계 결정 1·2
- **커밋 메시지**: `feat(db): qz_ 테이블·제약·인덱스·RLS 정책·트리거 마이그레이션`

## 3. 채점용 이메일 로그인과 깃허브 로그인, 역할 결정

- **할 일**
  - Supabase Auth로 이메일·비밀번호 로그인과 깃허브 로그인을 붙인다.
  - 프로필이 없는 사용자는 `/onboarding`에서 역할과 `display_name`을 고른다.
  - 채점용 계정 5개를 만든다.
- **만들 파일**
  - `src/lib/supabase/server.ts`, `src/lib/supabase/client.ts`: `@supabase/ssr` 클라이언트. publishable 키만 쓴다.
  - `src/middleware.ts`: 세션 갱신
  - `src/app/login/page.tsx`: `login-email`, `login-password`, `login-submit`, `login-github`
  - `src/app/auth/callback/route.ts`: 깃허브 인증 뒤 배포 주소로 복귀
  - `src/app/onboarding/page.tsx`와 Server Action: `qz_create_profile` 호출
  - `src/components/Header.tsx`: 로그인 상태에서 `logout`
  - `supabase/migrations/0005_profile_functions.sql`: `qz_create_profile`
- **설정(코드 밖)**
  - 깃허브 OAuth App: 콜백 주소 `https://<프로젝트ID>.supabase.co/auth/v1/callback`
  - Supabase Auth URL 설정: Site URL을 배포 주소로, Redirect URL 목록에 `<배포 주소>/auth/callback`
  - 채점용 계정 5개: 공고 4.2절 1번 표의 이메일, 쪽지의 비밀번호, 이메일 확인 생략(Auto Confirm)
    - `qz_profiles`에는 `display_name` 출제자1·출제자2·응시자1·응시자2·응시자3을 넣는다.
    - `role`은 출제자 계정에 `setter`, 응시자 계정에 `player`로 둔다.
- **확인 방법**
  1. 배포 앱의 `/login`에서 응시자1 계정으로 로그인하면 첫 화면에 `logout`이 보인다(Playwright MCP 대화 화면).
  2. `login-github`를 누르면 `github.com/login/oauth` 주소로 이동한다. 인증 뒤 배포 주소로 돌아온다(Playwright MCP, 공고 3.3절 7번 캡처).
  3. Supabase MCP `execute_sql`: `select u.email, p.display_name, p.role from auth.users u join qz_profiles p on p.user_id = u.id where u.email like 'haewoong150+%'`의 출력이 5행이고, 4.2절 1번 표와 같다.
  4. `node scripts/probe.mjs role-change`: 응시자1 JWT로 아래 요청을 보내 둘 다 거부되는지 본다(요청·응답 원문).
     - `qz_profiles`에 `role=setter` PATCH
     - `qz_create_profile` 재호출
- **끝 기준**
  - 채점용 계정 5개가 배포 앱의 `/login`으로 로그인되고, `role`과 `display_name`이 4.2절 1번 표와 같다.
  - `login-github`가 깃허브 인증으로 갔다가 배포 주소로 돌아온다.
  - 역할을 바꾸는 요청이 서버에서 거부된다.
- **근거**: 2.1절 「사용자의 역할」 불릿, 2.3절 5번, 2.6.2항, 2.7.1항 「로그인은」 불릿, 4.2절 1번, 3.1.1항 기본 기능 ⑦, 3.2절 2번
- **커밋 메시지**: `feat(auth): 이메일·깃허브 로그인, 첫 로그인 역할 선택, logout`

## 4. 대회 개최

- **할 일**
  - 출제자가 대회 이름, 시작 시각, 종료 시각을 넣어 대회를 만든다. 시각은 한국 시각으로 해석한다.
  - 첫 화면에 대회 목록과 `contest-link`를 두고, 대회 화면(S4)의 뼈대를 만든다.
  - 대회 목록은 시작 전, 진행 중, 끝난 대회를 모두 한 번에 가져온다. 쪽 나누기, 「더 보기」 단추, 개수 제한을 두지 않는다(2.6.1항, 설계 결정 10).
- **만들 파일**
  - `src/lib/time.ts`
    - `parseKst(value)`: 오프셋 없으면 `+09:00`을 붙여 해석한다.
    - `formatKst(date)`: `Asia/Seoul`로 표시한다.
  - `src/lib/time.test.ts`: `2026-12-15T09:00`과 `2026-12-15T09:00:00+09:00`이 같은 UTC 시각(`2026-12-15T00:00:00Z`)이 되는지 본다.
  - `src/app/contests/new/page.tsx`와 Server Action: `contest-title`, `contest-starts`(`datetime-local`), `contest-ends`, `contest-save`
  - `src/app/page.tsx`: 대회 목록, `contest-link`, 출제자에게만 `contest-new`
    - 조회에 시각 조건, `limit`, `range`를 두지 않는다(2.6.1항, 설계 결정 10).
  - `src/app/contests/[id]/page.tsx`: 대회 이름, 시작·종료 시각 표시, `result` 자리
  - `supabase/migrations/0006_contest_functions.sql`: `qz_create_contest`, `qz_update_contest`, `qz_contest_view`
- **확인 방법**
  1. `npx vitest run src/lib/time.test.ts` 통과(명령과 출력 원문).
  2. 배포 앱에서 출제자1로 시작 `2026-12-15T09:00`, 종료 `2026-12-15T10:00` 대회를 만든다.
     - `execute_sql`로 본 `starts_at`이 `2026-12-15 00:00:00+00`이다.
     - 대회 화면에 「09:00」으로 보인다.
  3. 거부되어야 하는 요청: 화면 `result`의 「막힘」과 `probe.mjs` 원문으로 확인한다.
     - 길이 5분인 대회
     - 길이 24시간 1분인 대회
     - 시작 시각이 과거인 대회
     - 응시자 JWT의 `qz_create_contest` 호출
  4. 로그아웃 상태에서 첫 화면 → `contest-link` → 대회 화면이 열린다.
  5. 시작 전, 진행 중, 끝난 대회를 섞어 50개 이상 둔 상태에서, 로그아웃 상태의 첫 화면 `contest-link` 개수가 `select count(*) from qz_contests`와 같다(Playwright MCP `browser_evaluate`와 `execute_sql` 출력).
     - 끝난 대회와 진행 중인 대회는 시작 시각이 과거라 화면으로 만들 수 없으므로, 시험용 행은 `execute_sql`로 넣고 확인 뒤 지운다.
     - 「더 보기」 단추와 쪽 번호가 없다.
     - 시험용 행에는 실제 사람의 이름이나 학번을 쓰지 않는다. 지어낸 이름만 쓴다.
       근거: 공고 3.2절 4번 「실제 사람(수강생 포함)의 이름이나 학번을 문항, 계정, 캡처에 씀」
     - 확인이 끝나면 넣은 행을 반드시 지운다. 지웠는지 다시 조회해서 확인한다.
- **끝 기준**
  - 출제자가 한국 시각으로 넣은 대회가 맞는 UTC 시각으로 저장되고, 길이·과거 시작 위반 요청은 서버에서 거부된다.
  - 외부인이 첫 화면에서 시작 전·진행 중·끝난 대회 전부를 한 화면에 보고, `contest-link`로 대회 화면에 간다.
- **근거**: 2.2절 1번·3번, 2.6.3항, 2.6.6항 `contest-link`, 2.6.10항, 2.6.1항, 2.1절 「사용자별 역할은」 불릿(외부인), 3.1.1항 기본 기능 ①, 설계 결정 5
- **근거(12/04 반영)**: 2.6.1항 「첫 화면의 대회 목록에는」 불릿, 설계 결정 10
- **커밋 메시지**: `feat: 대회 개최(KST 해석)와 대회 목록·대회 화면`

## 5. 문항 등록과 승인 4조건

- **할 일**
  - 대회 화면에 문항 넣기 양식과 자료 칸을 둔다.
  - 초안마다 `question-approve`를 둔다.
  - 승인 4조건은 함수와 트리거 양쪽에서 검사한다.
  - 자료(`source-text`)는 문항보다 먼저 `source-save`로 저장할 수 있다. 승인 검사는 저장된 자료를 기준으로 한다(2.6.10항, 설계 결정 11).
  - 문항 넣기 양식은 화면에 1개다. 저장하면 양식의 문항 id와 입력 칸을 비우고, 양식은 그 자리에 남는다. 페이지 전체를 새로 불러오지 않고 카드 목록만 다시 그린다(2.6.10항, 설계 결정 11).
  - 초안 카드 1개에 본문(글자), 판단 기준, 근거 문장, 근거의 출처(글자), `question-approve`, 표지 없는 「고치기」를 둔다. 「고치기」는 같은 양식에 값을 채운다(2.6.10항, 2.2절 1번·3번, 설계 결정 11).
- **만들 파일**
  - `src/app/contests/[id]/QuestionForm.tsx`: `question-body`, `question-choice-1`~`4`, `question-correct`, `question-criterion`, `question-evidence`, `question-evidence-source`, `question-save`
    - 고칠 문항 id가 있으면 `qz_update_question`, 없으면 `qz_add_question`을 부른다. 저장 뒤 id와 칸을 비운다.
  - `src/app/contests/[id]/SourceForm.tsx`: `source-text`, `source-save`
    - 문항 넣기 양식보다 위에 둔다(설계 결정 11).
  - `src/app/contests/[id]/QuestionList.tsx`: 초안에만 `question-approve`. 승인한 문항에는 두지 않는다.
    - 초안 카드 목록이다. 카드 안 글에는 `question-body` 등 입력 칸 표지를 붙이지 않는다(설계 결정 11).
  - `supabase/migrations/0007_question_functions.sql`: `qz_save_source`, `qz_add_question`, `qz_update_question`, `qz_delete_question`, `qz_approve_question`
- **확인 방법**
  1. 출제자1로 4조건을 모두 채운 문항을 넣고 승인하면 `question-approve`가 사라진다(Playwright MCP).
  2. 아래 4가지 초안은 승인이 거부된다(화면 `result`와 `probe.mjs` 원문).
     - 최상급 표현 「가장」이 있는데 판단 기준이 빈 초안
     - 근거 문장이 자료에 없는 초안
     - 근거의 출처가 빈 초안
     - 선택지 2개가 같은 초안
  3. `probe.mjs`로 출제자2 JWT를 써서 출제자1 대회에 대해 두 가지를 시도한다. 둘 다 거부된다.
     - 문항 추가
     - 승인
  4. 승인한 문항의 본문을 고치면 `approved`가 false로 돌아간다(`execute_sql`).
  5. 응시자·외부인 JWT로 `qz_questions`와 `qz_contest_sources` GET → `[]` 또는 권한 오류.
  6. 채점 프로그램 순서 재현(Playwright MCP): 문항이 없는 대회에서 `source-text`에 자료를 넣고 `source-save`를 누른 뒤, 양식 1개에 「채우기 → `question-save` → 그 본문이 보이는 카드의 `question-approve`」를 5번 되풀이한다.
     - 저장 전에 `window.__probe = 1`을 넣고, 저장마다 그 값이 남아 있는지 본다(페이지를 새로 불러오면 사라짐).
     - 저장마다 카드가 1개 늘고, 양식의 입력 칸이 비어 있다.
     - 승인된 문항이 5개가 된다(`execute_sql`).
  7. 표지 개수(`browser_evaluate`): `question-body`, `question-choice-1`~`4`, `question-correct`, `question-criterion`, `question-evidence`, `question-evidence-source`가 카드가 여러 개일 때도 각각 1개다.
  8. 카드마다 본문 글과 `question-approve`가 같은 카드 요소 안에 있고, 그 카드 안에 다른 초안의 본문이 없다.
  9. 자료를 저장하지 않은 대회에서 승인 → 「막힘」(화면 `result`와 `probe.mjs` 원문).
  10. 시작 시각이 지난 대회에서 「고치기」로 저장 → 「막힘」, `qz_update_question` 직접 호출도 거부(`probe.mjs` 원문).
- **끝 기준**
  - 자료를 먼저 저장한 뒤, 양식 1개로 문항 5개를 연달아 저장·승인할 수 있다. 그동안 페이지를 다시 불러오지 않는다.
  - 4조건에 어긋난 초안의 승인은 서버에서 거부된다.
  - 입력 칸 표지 9종은 화면에 각각 1개다.
- **근거**: 2.2절 1번·2번, 2.5절 2번·3번·4번, 2.6.4항, 2.6.5항, 2.6.10항 「채점 프로그램은 양식 1개에」 불릿, 3.1.1항 기본 기능 ②, 설계 결정 2·8
- **근거(12/04 반영)**: 2.6.10항 「채점 프로그램은 문항을 넣기 전에」 불릿, 2.6.10항 「승인」 불릿의 「같은 카드」 문장, 2.2절 3번(시작 뒤 고치기 금지), 설계 결정 11
- **커밋 메시지**: `feat: 문항 등록·자료 저장·승인 4조건 검사`

## 6. AI 문항 초안과 실패 처리

- **할 일**: `ai-draft`를 누르면 서버가 `source-text`의 자료로 오픈라우터를 호출해 초안을 넣는다. 실패하면 `result`에 「실패」를 보이고 손으로 넣는 칸을 안내한다.
- **만들 파일**
  - `src/lib/ai/openrouter.ts`: 서버 전용(`import 'server-only'`). 키는 `OPENROUTER_API_KEY`.
  - `src/app/api/ai-draft/route.ts`
    - 출제자·대회 소유·시작 전 확인
    - 오픈라우터 호출
    - 응답 형식 검사
    - `qz_add_question(origin='ai')`
  - `src/app/contests/[id]/AiDraftButton.tsx`: `ai-draft`. 실패하면 「실패: … 아래 칸에 직접 문항을 넣으세요」를 보인다.
- **확인 방법**
  1. 자료를 넣고 `ai-draft`를 누르면 초안이 생기고 `approved=false`다(Playwright MCP, `execute_sql`).
  2. `OPENROUTER_API_KEY`를 틀린 값으로 둔 로컬 실행에서 `ai-draft`를 누르면 `result`가 「실패」로 시작하고, 손으로 넣는 칸 안내가 보인다(콘솔 화면과 `git log -1 --oneline`).
  3. `npm run build` 뒤 브라우저 번들에 키 문자열이 없다. `grep -r "OPENROUTER\|sk-or-" .next/static` 출력이 비어 있다.
  4. 응시자 JWT로 `/api/ai-draft` POST → 거부(요청·응답 원문).
- **끝 기준**
  - `ai-draft`를 누르면 초안 카드가 생기거나, 실패하면 `result`가 「실패」로 시작하고 손으로 넣는 칸을 안내한다.
  - 빌드 결과물과 저장소에 오픈라우터 키가 없다.
- **근거**: 2.5절 1번·2번, 2.6.4항 `ai-draft`, 2.7.1항 「오픈라우터 키」 불릿, 3.1.1항 기본 기능 ⑧(「저장소에 AI 호출 코드가 있어야 함」), 3.2절 3번
- **커밋 메시지**: `feat: AI 문항 초안 생성과 실패 안내`

## 7. 응시 시작과 이어풀기

- **할 일**
  - `start-attempt`로 응시를 시작한다. 시작할 때 문항 순서와 선택지 순서를 섞어 `qz_attempt_items`에 저장한다.
  - 미제출 응시가 있으면 표지 없는 「이어 풀기」로 같은 응시를 연다.
  - 이어 풀기는 시각을 검사하지 않는다(2.2절 5번, 설계 결정 4).
  - 응시 화면은 그 응시의 문항 전체를 1개 화면에 보인다. 「다음」 단추로 넘기지 않는다(2.6.6항, 설계 결정 9).
  - `answer-choice`는 그 문항의 `attempt-question` 요소 안에 둔다(2.6.6항, 설계 결정 9).
  - 응시 화면은 들어올 때 `qz_start_attempt`를 부르지 않고, 자기 응시를 읽은 뒤 `qz_attempt_questions`로 문항을 가져온다(설계 결정 9).
- **만들 파일**
  - `supabase/migrations/0008_attempt_functions.sql`: `qz_start_attempt`, `qz_attempt_questions`, `qz_save_response`
    - `qz_start_attempt`는 기존 응시를 먼저 읽고, 없을 때만 시각·문항 수를 검사한다. `qz_attempt_questions`는 시각을 검사하지 않는다(설계 결정 4·9).
  - `src/app/contests/[id]/StartAttempt.tsx`
    - 미제출 응시가 없을 때만 `start-attempt`
    - 있으면 「이어 풀기」 링크(표지 없음)
  - `src/app/contests/[id]/attempt/page.tsx`: `attempt-question`(보이는 순서대로), `answer-choice`(값은 원래 선택지 번호), `submit-answers`, `result`, 남은 시간 표시
- **확인 방법**
  1. 응시자1로 시작한 뒤 새로고침, 대회 화면 재진입 → 같은 순서가 나온다. 두 화면의 `attempt-question` 글 순서를 비교한 캡처를 남긴다.
  2. 응시자1과 응시자2의 문항 순서가 다르다. 문항 5개면 같을 확률이 1/120이므로, 같게 나오면 한 번 더 본다.
  3. 거부되어야 하는 요청(`result` 「막힘」, `probe.mjs` 원문)
     - 승인 문항 4개인 대회에서 시작
     - 승인 문항 21개인 대회에서 시작
     - 시작 시각 전에 시작
     - 종료 시각 뒤에 시작
     - 출제자 계정으로 시작
  4. 동시 요청: `probe.mjs start-race`로 같은 응시자 JWT의 `qz_start_attempt`를 10개 동시에 보낸다.
     - `select count(*) from qz_attempts where contest_id=… and player_id=…`가 1이다.
     - 10개 응답이 모두 같은 attempt id다.
  5. `qz_attempt_questions` 응답 원문에 `correct_choice`, `criterion`, `evidence` 키가 없다.
  6. 응시 화면 구조(Playwright MCP `browser_evaluate`)
     - `attempt-question` 개수가 그 대회의 승인 문항 수와 같다. 한 화면에 모두 있고 「다음」 단추가 없다.
     - 모든 `answer-choice`가 `closest('[data-testid="attempt-question"]')`로 문항 요소를 찾고, 각 `attempt-question` 안의 `answer-choice`가 4개다.
- **끝 기준**
  - 응시를 시작하면 모든 문항이 한 화면에 섞인 순서로 나오고, 선택지가 각 문항 요소 안에 4개씩 있다.
  - 새로고침이나 재진입에도 같은 응시·같은 순서가 나오고, 동시 요청에도 응시는 1개다.
  - 시작 조건을 어긴 요청은 서버에서 거부된다.
- **근거**: 2.2절 3번·4번·7번, 2.1절 「출제자는 자기가」 불릿, 2.6.6항 `start-attempt`·`attempt-question`·`answer-choice`, 2.3절 1번, 설계 결정 2·3·4
- **근거(12/04 반영)**: 2.6.6항 `attempt-question`(「문항 전체를 1개 화면에」), 2.6.6항 `answer-choice`(「attempt-question 요소 안에」), 2.2절 5번 「제한 시간이 지난 뒤 응시 화면에 다시 들어와도」, 설계 결정 9
- **커밋 메시지**: `feat: 응시 시작(섞기 저장)·이어 풀기·동시 요청 1건 보장`

## 8. 답안 제출과 채점, 지각 판정

- **할 일**
  - `submit-answers`로 제출하면 DB 시각으로 `submitted_at`, `is_late`, `score`를 정한다.
  - `result`에 「제출」 또는 「지각」을 보인다.
  - 제한 시간이 지나도 응시 화면은 문항, 선택지, `submit-answers`를 그대로 보인다. 그 제출은 받고 서버가 지각으로 기록한다(2.2절 5번, 설계 결정 5·9).
  - 제출한 응시로 응시 화면에 들어와도 문항과 선택지를 보이고, `result`에 「막힘: 이미 냈음」을 보인다. 재제출은 서버에서 막는다(2.6.6항, 2.2절 4번, 설계 결정 9).
- **만들 파일**
  - `supabase/migrations/0009_submit_function.sql`: `qz_submit_attempt`
  - `src/app/contests/[id]/attempt/actions.ts`: 제출 Server Action. 브라우저 시각은 보내지 않는다.
- **확인 방법**
  1. 제한 시간 안에 제출 → `result`가 「제출」로 시작한다.
     - `score`가 맞힌 수와 같은지 `execute_sql`로 계산해 비교한다.
  2. 시작 뒤 5분이 넘어 제출 → `result`가 「지각」으로 시작한다.
     - `is_late=true`, `score=0`이다.
     - 실제로 5분 넘게 기다려서 본다. `started_at`을 SQL로 고쳐 흉내 내지 않는다.
  3. 종료 시각 직전에 시작해 종료 시각 뒤, 제한 시간 안에 제출 → 「제출」.
  4. 거부되어야 하는 요청(`probe.mjs` 원문)
     - 제출 뒤 다시 제출
     - 제출 뒤 `qz_save_response`
     - `qz_responses` 직접 PATCH
     - `qz_attempts.score` 직접 PATCH
     - 남의 attempt id로 제출
     - `submitted_at`을 넣은 요청 본문(서버가 무시하는지 확인)
  5. 채점 프로그램 순서 재현(Playwright MCP): 응시를 시작하고 응시 화면을 떠난다. 시작 뒤 300초가 지나고 15초쯤 뒤에 응시 화면에 다시 들어온다.
     - `attempt-question`과 `answer-choice`가 보인다.
     - 답을 고르고 `submit-answers`를 누르면 `result`가 「지각」으로 시작한다. `is_late=true`, `score=0`이다(`execute_sql`).
     - 대회 종료 시각이 지난 뒤에 다시 들어온 경우도 같은지 본다.
  6. 제출한 응시로 응시 화면에 다시 들어오면 `attempt-question`과 `answer-choice`가 보이고 `result`가 「막힘」으로 시작한다.
- **끝 기준**
  - 제한 시간 안 제출은 「제출」, 지난 뒤 제출은 「지각」으로 서버 시각에 따라 기록된다.
  - 제한 시간이 지난 뒤 다시 들어와도 문항과 선택지가 남아 있어 제출할 수 있다.
  - 재제출과 점수·답안 변경 요청은 서버에서 거부된다.
- **근거**: 2.2절 4번·5번·6번, 2.3절 5번, 2.6.6항 `submit-answers`·`result`, 3.1.1항 기본 기능 ③, 설계 결정 5
- **근거(12/04 반영)**: 2.2절 5번 「제한 시간이 지난 뒤 응시 화면에 다시 들어와도」, 2.6.6항(제출한 응시로 다시 들어와도 문항을 보임), 설계 결정 9
- **커밋 메시지**: `feat: 답안 제출·서버 시각 채점·지각 판정`

## 9. 내 답안과 정답 공개 시각

- **할 일**: 대회 화면에 `my-answers`를 둔다. 정답 공개 시각(종료 + 5분) 전에는 정답과 맞고 틀림을 보이지 않는다.
- **만들 파일**
  - `supabase/migrations/0010_my_answers_function.sql`: `qz_my_answers`
  - `src/app/contests/[id]/MyAnswers.tsx`: `my-answers`, `my-score`, `my-answer-row`, `my-choice`, 공개 뒤에만 `correct-choice`
- **확인 방법**
  1. 공개 전에 제출 직후 `my-score`가 보인다.
     - `my-answer-row` 안에 「정답」, 「오답」, 「맞음」, 「틀림」, ✓가 없다. Playwright MCP로 행의 글을 읽어 확인한다.
  2. `qz_my_answers` 응답 원문에서 공개 전 `correct_choice`가 null이다.
  3. 공개 시각이 지난 뒤 `correct-choice`가 보인다.
     - 대회 길이 6분짜리로 시험하면 시작부터 약 11분 뒤다.
  4. 응시자2 JWT로 응시자1 답을 요청하면 남의 행이 나오지 않는다(`probe.mjs` 원문).
     - `qz_responses`
     - `qz_my_answers`
  5. 외부인 JWT 없이 `qz_my_answers` 호출 → 거부.
- **끝 기준**
  - 제출 직후 `my-score`가 보이고, 공개 시각 전에는 `my-answer-row`에 정답·맞고 틀림 글이 없으며 응답에도 `correct_choice`가 없다.
  - 공개 시각 뒤에는 `correct-choice`가 보이고, 남의 답안은 요청해도 나오지 않는다.
- **근거**: 2.3절 1번·2번·3번, 2.6.7항, 3.1.1항 기본 기능 ④와 허점 점검 예, 설계 결정 2·5
- **커밋 메시지**: `feat: 내 답안·점수와 정답 공개 시각 처리`

## 10. 순위표

- **할 일**: 대회 화면에 순위표를 둔다. 외부인도 본다.
- **만들 파일**
  - `supabase/migrations/0011_leaderboard_function.sql`: `qz_leaderboard`
  - `src/app/contests/[id]/Leaderboard.tsx`: `leaderboard-row`와 그 안의 `rank`, `name`, `score`, `elapsed`(숫자만)
  - `src/lib/leaderboard.test.ts`(선택): 화면 쪽에서 순위를 다시 계산하지 않는지 보는 시험
- **확인 방법**
  1. 시험 데이터로 `qz_leaderboard` 출력이 기대와 같다.
     - 점수·시간이 같은 두 명 → 순위 1, 1, 그다음 3
     - 지각 1명, 미제출 1명은 빠짐
  2. 로그아웃 상태에서 첫 화면 → `contest-link` → 대회 화면의 순위표가 보인다(Playwright MCP).
  3. 순위표 응답 원문과 화면 HTML에 `@`와 이메일이 없다.
     - `probe.mjs leaderboard-anon` 원문
     - 브라우저 Network 탭 응답
  4. `rank`, `score`, `elapsed` 요소의 글이 `/^\d+$/`에 맞는다(Playwright MCP `browser_evaluate`).
- **끝 기준**
  - 외부인이 첫 화면 → 대회 화면에서 순위표를 보고, 지각·미제출은 빠지며 공동 순위 뒤는 건너뛴다(1, 1, 3).
  - `rank`, `score`, `elapsed`는 숫자만이고, 응답과 화면에 이메일이 없다.
- **근거**: 2.3절 3번·4번, 2.6.8항, 2.2절 6번, 3.1.1항 기본 기능 ⑤·⑥, 3.1.1항 규칙 준수 예, 설계 결정 6
- **커밋 메시지**: `feat: 순위표(제한 시간 내 제출만, 공동 순위 건너뛰기)`

## 11. 화면 이탈 횟수

- **할 일**
  - 응시 화면에서 이탈을 감지해 `qz_record_leave`로 1씩 늘린다.
  - 응시 화면에 표지 없이 글로 보인다.
  - 출제자의 응시 목록에 `leave-count`로 보인다.
- **만들 파일**
  - `supabase/migrations/0012_leave_functions.sql`: `qz_record_leave`, `qz_attempt_list`
  - `src/app/contests/[id]/attempt/LeaveTracker.tsx`: `visibilitychange`·`blur` 감지. 나갔다 돌아오기 1번을 1회로 센다.
  - `src/app/contests/[id]/AttemptList.tsx`: 출제자에게만. 응시마다 `leave-count`.
- **확인 방법**
  1. 응시 중 다른 탭으로 2번 옮겨 갔다 오면, 응시 화면에 「응시 화면을 2번 벗어났습니다. 이 횟수는 출제자에게 보입니다.」가 보인다. 출제자1 화면의 `leave-count`도 2다(Playwright MCP).
  2. 거부되어야 하는 요청(`probe.mjs` 원문)
     - 응시자2 JWT로 응시자1 attempt의 `qz_record_leave`
     - `qz_attempts.leave_count` 직접 PATCH(0으로)
     - 제출 뒤 `qz_record_leave`
  3. 이탈 횟수가 점수에 영향이 없다. 같은 답, 다른 이탈 횟수인 두 응시의 `score`가 같다.
  4. 출제자2 JWT로 출제자1 대회의 `qz_attempt_list` → 거부.
- **끝 기준**
  - 응시 중 다른 탭으로 옮겨 간 횟수가 응시 화면의 글과 출제자 응시 목록의 `leave-count`에 같게 보인다.
  - 남의 횟수를 바꾸거나 자기 횟수를 줄이는 요청은 서버에서 거부된다.
- **근거**: 2.2절 8번, 2.6.1항(응시 목록, `leave-count`), 2.6.6항 `leave-count`, 1.2절 「앱은 검색할 기회를」 불릿, 설계 결정 7
- **커밋 메시지**: `feat: 화면 이탈 횟수 기록과 출제자 응시 목록`

## 12. 허점 막기

- **할 일**
  - 앞 작업의 개별 확인을 모아, 규칙을 어기는 요청 전체를 한 번에 다시 보낸다.
  - 막히지 않은 것이 있으면 고친다. 리뷰어 에이전트로 다른 사용자의 데이터를 읽거나 고치는 길을 찾게 한다.
- **만들 파일**
  - `scripts/probe.mjs`: 아래 항목을 `all` 명령으로 묶는다.
  - `.claude/agents/security-reviewer.md`: 리뷰어 서브에이전트(공고 1.2절 마지막 불릿, 3.3절 3번)
- **보낼 요청(항목마다 요청·응답 원문을 저장)**

  | # | 요청 | 기대 | 근거 |
  |---|---|---|---|
  | 1 | 외부인이 `qz_questions?select=correct_choice` | `[]`/거부 | 2.3절 1번, 3.1.1항 예 |
  | 2 | 응시자가 응시 중 `qz_questions`, `qz_contest_sources` | `[]` | 2.3절 1번, 설계 결정 2 |
  | 3 | 응시자가 자기·남의 `score`, `role`, `leave_count` PATCH | 거부 | 2.3절 5번, 2.2절 8번 |
  | 4 | 응시자가 남의 attempt로 `qz_attempt_questions`, `qz_save_response`, `qz_submit_attempt` | 거부 | 2.3절 3번 |
  | 5 | 응시자가 `qz_responses`·`qz_attempts`에서 남의 행 GET | `[]` | 2.3절 3번 |
  | 6 | 출제자가 남의 대회에 문항 추가·승인·시각 변경 | 거부 | 2.2절 1번 |
  | 7 | 출제자가 시작 뒤 자기 대회의 문항·정답·시각 변경, 문항 추가·삭제·승인 | 거부 | 2.2절 3번 |
  | 8 | 출제자가 자기 대회 응시 | 거부 | 2.1절 |
  | 9 | 같은 응시자의 동시 시작 10건 | 응시 1개 | 2.2절 4번 |
  | 10 | 제출 뒤 재제출, 답 변경 | 거부 | 2.2절 4번 |
  | 11 | 요청 본문에 `started_at`·`submitted_at`·`score`를 넣어 보내기 | 무시됨 | 2.2절 5번 |
  | 12 | 그 응시에 없는 문항 id로 답 저장 | 거부 | 설계 결정 3 |
  | 13 | 외부인이 순위표 요청 | 이메일 없음 | 2.3절 4번 |
  | 14 | 저장소·번들의 키 검사: `git log -p` 전체와 `.next/static`에서 `sk-or-`, `sb_secret_`, `service_role` 검색 | 출력 없음 | 2.7.1항, 3.2절 3번 |

- **확인 방법**
  1. `node scripts/probe.mjs all`의 출력 원문에서 14항목이 모두 기대대로다. 그 출력과 같은 터미널의 `git log -1 --oneline`을 함께 저장한다(공고 3.3절 5번 나.).
  2. Supabase MCP `get_advisors`(security) 출력에 경고가 없다. 있으면 항목마다 판단 근거를 남긴다.
  3. 리뷰어 에이전트의 지적은 직접 요청을 보내 재현한 뒤에만 「실제와 다른 곳」으로 기록한다(공고 3.3절 5번 「리뷰어 에이전트나 스킬의 지적을 인용한 것만으로는」 불릿).
- **끝 기준**
  - `node scripts/probe.mjs all` 출력에서 14항목이 모두 기대대로이고, 그 출력과 같은 터미널의 `git log -1 --oneline`이 함께 저장되어 있다.
- **근거**: 2.4절, 3.1.1항 「앱 허점 점검」 불릿, 1.2절 「규칙을 어떻게 어길 수 있는지」 불릿, 1.2절 「강의 7장에서 배운 대로 리뷰어 에이전트를」 불릿, 3.3절 5번
- **커밋 메시지**
  - 고치기 전 상태: `test: 허점 점검 스크립트와 고치기 전 결과`
  - 고친 뒤: `fix: 허점 점검에서 막히지 않은 요청 차단`

## 13. 이 목록 밖에서 마감 전에 할 일(작업 순서와 별개)

1~12번에 들어가지 않았지만, 공고가 마감 전에 요구하는 것이다.

- `docs/TEST-PLAN.md` 작성과 커밋(3.3절 2번, 3.2절 7번)
- `README.md`: 앱 주소, 역할별 쓰는 법, 접근 제한 방식(「2가지 방식을 함께 씀」), 2.7.3항에 더한 테이블과 열(4.2절 2번, 2.7.2항)
- 커스텀 명령어 1개 이상: `.claude/commands/` 또는 `.claude/skills/`(3.2절 7번, 3.3절 2번)
- 스킬 파일: `.claude/skills/`(3.3절 3번)
- `db/schema.sql`: Supabase MCP로 현재 테이블·제약·정책을 내보내 저장(2.7.2항)
- 마감 판 태그 `final`과 `git push origin main --tags`(4.1절 1번·4번)
- 마감 뒤에는 앱 코드를 바꾸지 않는다. 앱 코드는 문서(`*.md`, 저장소 맨 위의 `docs/`, `report/`, `.claude/`, `tests/`, `*.test.*`, `*.spec.*`)를 뺀 모든 파일이고, `package.json`, 잠금 파일, 설정 파일, `db/schema.sql`, `public/`의 파일도 포함한다. 그러므로 `db/schema.sql`은 `final` 전에 확정한다(3.2절 1번).

## 14. 12/04에 더해진 7건의 처리 단계

| # | 12/04 더함 | 절·항 | 처리 단계 | 그 단계의 확인 |
|---|---|---|---|---|
| 1 | 제한 시간이 지난 뒤 응시 화면에 다시 들어와도 응시 문항과 선택지가 남아 있어, 답을 고르고 `submit-answers`로 낼 수 있어야 함 | 2.2절 5번 | 7(이어 풀기·응시 화면 로딩), 8(지각 접수) | 8단계 확인 5번 |
| 2 | 첫 화면의 대회 목록에는 시작 전, 진행 중, 끝난 대회를 모두 보여 줌 | 2.6.1항 | 4 | 4단계 확인 5번 |
| 3 | 응시 화면에 그 응시의 문항 전체를 1개 화면에 보여 줌 | 2.6.6항 | 7 | 7단계 확인 6번 |
| 4 | 선택지는 그 문항의 `attempt-question` 요소 안에 둠 | 2.6.6항 | 7 | 7단계 확인 6번 |
| 5 | 채점 프로그램은 문항을 넣기 전에 대회의 자료를 `source-text`에 넣음 | 2.6.10항 | 5 | 5단계 확인 6번·9번 |
| 6 | 초안은 본문 글과 `question-approve`가 같은 카드(표라면 같은 행) 안에 있는 것임 | 2.6.10항 | 5 | 5단계 확인 6번·8번 |
| 7 | 앱 코드: 문서를 뺀 모든 파일(`package.json`, 잠금 파일, 설정 파일, `db/schema.sql`, `public/`의 파일 포함) | 3.2절 1번 | 13(마감 전에 할 일) | 화면 기능이 아니므로 시험 없음. `final` 뒤 `git log final..main`이 비어 있는지 본다 |

## 15. 서브에이전트와 스킬을 구별해 활용한 원칙(보고서용, 공고 3.3절 3번)

공고 3.3절 3번은 보고서에 「서브에이전트와 스킬을 구별해 활용한 원칙, 각각에 맡긴 일, 각각의 지적을 받아들였는지와 그 근거」를 적으라고 한다. 이 절은 그 내용을 모아 두는 자리다. 파일은 태그 `final`의 마감 판에 들어가야 한다(3.3절 3번).

### 15.1 넣은 파일

| 종류 | 파일 | 맡긴 일 |
|---|---|---|
| 서브에이전트 | `.claude/agents/security-reviewer.md` | 코드·SQL·정책을 읽고 남의 데이터 읽기·쓰기, 정답 유출, 시각 조작 같은 허점을 재현 요청으로 보고(1.2절 「강의 7장에서 배운 대로 리뷰어 에이전트를」 불릿, 12단계) |
| 서브에이전트 | `.claude/agents/spec-reviewer.md` | 문서·코드를 공고(11/27, 12/04)와 CLAUDE.md에 대조해 어긋나거나 빠진 곳을 표로 보고 |
| 스킬 | `.claude/skills/testid-check/SKILL.md` | 화면마다 표지 점검(2.6.11항 코드, 입력 칸 중복, 응시 화면 구조) 절차 |
| 스킬 | `.claude/skills/evidence-record/SKILL.md` | 「막았다·통과했다」 보고와 3.3절 5번 가·나·다 증거를 남기는 절차 |
| 커스텀 명령어 | `.claude/commands/before-fix.md` | 고치기 전 상태 커밋과 증거 파일 틀 만들기(1.2절 「작업은 아래 순서로」 2번) |
| 커스텀 명령어 | `.claude/commands/notice-check.md` | `spec-reviewer`로 공고 대조를 시키고, 보고된 줄을 직접 열어 확인 |

### 15.2 구별한 원칙

- 만들 때 정한 기준: 결과를 만든 세션과 **떨어진 눈**으로 판단해야 하는 일(리뷰)은 서브에이전트에게, 메인 세션이 **같은 순서로 되풀이할 절차**는 스킬에게 맡긴다. 서브에이전트는 읽기 도구만 가지고 보고만 하며, 그 지적은 메인 세션이 직접 실행해 확인한 뒤에만 받아들인다(3.3절 5번 「리뷰어 에이전트나 스킬의 지적을 인용한 것만으로는」 불릿).
- 실제로 써 본 뒤 원칙을 고쳤으면 여기에 적는다: 마감 전 채움

### 15.3 지적을 받아들였는지와 그 근거

| 날짜(KST) | 누구(에이전트·스킬) | 지적 | 받아들였는가 | 근거(직접 실행한 명령·요청과 출력, 커밋) |
|---|---|---|---|---|
| 마감 전 채움 | | | | |

- 이 표에는 실제로 실행한 것만 적는다. 꾸민 사례는 보고서 점수에서 10점을 감점한다(3.2절 8번).
