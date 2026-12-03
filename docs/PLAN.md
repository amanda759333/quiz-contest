<!-- 작성일시: 2026-12-03 19:56 (KST) -->

# 구현 계획

- 바탕 문서: `docs/DESIGN.md`(이하 「설계」), `docs/PRD.md`, `docs/기말 과제 공고 261126.md`(이하 「공고」)
- 근거 표기: 공고의 절·항과 번호. 설계의 결정 번호는 「설계 결정 N」으로 적는다.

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
- **근거**: 2.1절 「사용자의 역할」 불릿, 2.3절 5번, 2.6.2항, 2.7.1항 「로그인은」 불릿, 4.2절 1번, 3.1.1항 기본 기능 ⑦, 3.2절 2번
- **커밋 메시지**: `feat(auth): 이메일·깃허브 로그인, 첫 로그인 역할 선택, logout`

## 4. 대회 개최

- **할 일**
  - 출제자가 대회 이름, 시작 시각, 종료 시각을 넣어 대회를 만든다. 시각은 한국 시각으로 해석한다.
  - 첫 화면에 대회 목록과 `contest-link`를 두고, 대회 화면(S4)의 뼈대를 만든다.
- **만들 파일**
  - `src/lib/time.ts`
    - `parseKst(value)`: 오프셋 없으면 `+09:00`을 붙여 해석한다.
    - `formatKst(date)`: `Asia/Seoul`로 표시한다.
  - `src/lib/time.test.ts`: `2026-12-15T09:00`과 `2026-12-15T09:00:00+09:00`이 같은 UTC 시각(`2026-12-15T00:00:00Z`)이 되는지 본다.
  - `src/app/contests/new/page.tsx`와 Server Action: `contest-title`, `contest-starts`(`datetime-local`), `contest-ends`, `contest-save`
  - `src/app/page.tsx`: 대회 목록, `contest-link`, 출제자에게만 `contest-new`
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
- **근거**: 2.2절 1번·3번, 2.6.3항, 2.6.6항 `contest-link`, 2.6.10항, 2.6.1항, 2.1절 「사용자별 역할은」 불릿(외부인), 3.1.1항 기본 기능 ①, 설계 결정 5
- **커밋 메시지**: `feat: 대회 개최(KST 해석)와 대회 목록·대회 화면`

## 5. 문항 등록과 승인 4조건

- **할 일**
  - 대회 화면에 문항 넣기 양식과 자료 칸을 둔다.
  - 초안마다 `question-approve`를 둔다.
  - 승인 4조건은 함수와 트리거 양쪽에서 검사한다.
- **만들 파일**
  - `src/app/contests/[id]/QuestionForm.tsx`: `question-body`, `question-choice-1`~`4`, `question-correct`, `question-criterion`, `question-evidence`, `question-evidence-source`, `question-save`
  - `src/app/contests/[id]/SourceForm.tsx`: `source-text`, `source-save`
  - `src/app/contests/[id]/QuestionList.tsx`: 초안에만 `question-approve`. 승인한 문항에는 두지 않는다.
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
- **근거**: 2.2절 1번·2번, 2.5절 2번·3번·4번, 2.6.4항, 2.6.5항, 2.6.10항 「채점 프로그램은 양식 1개에」 불릿, 3.1.1항 기본 기능 ②, 설계 결정 2·8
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
- **근거**: 2.5절 1번·2번, 2.6.4항 `ai-draft`, 2.7.1항 「오픈라우터 키」 불릿, 3.1.1항 기본 기능 ⑧(「저장소에 AI 호출 코드가 있어야 함」), 3.2절 3번
- **커밋 메시지**: `feat: AI 문항 초안 생성과 실패 안내`

## 7. 응시 시작과 이어풀기

- **할 일**
  - `start-attempt`로 응시를 시작한다. 시작할 때 문항 순서와 선택지 순서를 섞어 `qz_attempt_items`에 저장한다.
  - 미제출 응시가 있으면 표지 없는 「이어 풀기」로 같은 응시를 연다.
- **만들 파일**
  - `supabase/migrations/0008_attempt_functions.sql`: `qz_start_attempt`, `qz_attempt_questions`, `qz_save_response`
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
- **근거**: 2.2절 3번·4번·7번, 2.1절 「출제자는 자기가」 불릿, 2.6.6항 `start-attempt`·`attempt-question`·`answer-choice`, 2.3절 1번, 설계 결정 2·3·4
- **커밋 메시지**: `feat: 응시 시작(섞기 저장)·이어 풀기·동시 요청 1건 보장`

## 8. 답안 제출과 채점, 지각 판정

- **할 일**
  - `submit-answers`로 제출하면 DB 시각으로 `submitted_at`, `is_late`, `score`를 정한다.
  - `result`에 「제출」 또는 「지각」을 보인다.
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
- **근거**: 2.2절 4번·5번·6번, 2.3절 5번, 2.6.6항 `submit-answers`·`result`, 3.1.1항 기본 기능 ③, 설계 결정 5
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
