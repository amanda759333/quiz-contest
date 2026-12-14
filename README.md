<!-- 작성일시: 2026-12-05 02:18 (KST) -->

# 공정한 온라인 퀴즈 대회 웹 앱

기말 과제(공고: `docs/기말 과제 공고 261126.md`, 12/04 보완 `docs/기말 과제 공고 261204.pdf`)로 만든 퀴즈 대회 웹 앱이다.

> 이 문서는 2026-12-08 현재 저장소의 코드, `db/schema.sql`, 배포 앱을 읽고 고쳐 적었다. 마감 전에 바뀌는 것이 있으면 그때 고친다.

## 주소와 제출자

| 항목 | 값 |
|---|---|
| 저장소 | https://github.com/amanda759333/quiz-contest |
| 배포 | https://quiz-contest-six.vercel.app |
| Supabase | https://rxgvvyqnjjlfvzufwose.supabase.co (프로젝트 `rxgvvyqnjjlfvzufwose`) |
| 제출자 | 1917 권정원 |

- 배포 앱의 모든 화면 아래에 커밋 번호(`build-sha`)와 제출자(`submitter`)가 보인다(`src/components/Footer.tsx`).

## 문서 경로

공고 3.3절 2번의 기본 경로를 그대로 쓴다.

| 문서 | 경로 |
|---|---|
| PRD | `docs/PRD.md` |
| 설계 | `docs/DESIGN.md` |
| 구현 계획 | `docs/PLAN.md` |
| 시험 계획 | `docs/TEST-PLAN.md` |
| 커스텀 명령어 | `.claude/commands/` (`before-fix.md`, `notice-check.md`) |
| 증거 | `report/` (`evidence-01-rls.md`, `evidence-02-create-profile.md`, `evidence-05-security.md`), `report/evidence/` |

## 접근 제한 방식

**강의 7장 방식과 강의 8장 방식을 함께 쓴다.** 설계 결정은 `docs/DESIGN.md` 결정 1에 있다. 아래는 실제 코드와 `db/schema.sql`에서 확인한 내용이다.

### 강의 8장 방식(Supabase 로그인과 RLS): DB가 막는다

- 로그인은 Supabase Auth로 한다. 이메일·비밀번호 로그인과 깃허브 로그인을 둔다(`src/app/login/LoginForm.tsx`).
- `qz_` 테이블 7개 모두 RLS를 켰다(`db/schema.sql` 4절).
- `anon`·`authenticated`에 준 테이블 권한은 SELECT 7개뿐이다(`db/schema.sql` 3절).
  - `anon`: `qz_contests`만 읽을 수 있다.
  - `authenticated`: `qz_profiles`, `qz_contests`, `qz_contest_sources`, `qz_attempts`, `qz_attempt_items`, `qz_responses`를 읽을 수 있다.
  - INSERT·UPDATE·DELETE 권한은 어느 테이블에도 없다.
  - `qz_questions`에는 어떤 권한도 주지 않았다. `correct_choice`가 있는 테이블이기 때문이다.
- 읽을 수 있는 행은 RLS 정책 6개가 거른다(`db/schema.sql` 5절). 예: 응시 행과 답 행은 자기 것이거나 그 대회의 출제자일 때만 보인다.
- 쓰기는 `SECURITY DEFINER` 함수로만 한다. 함수 안에서 `auth.uid()`와 DB 시각 `now()`로 규칙을 검사하고, 어기면 「막힘: …」 오류를 낸다.
  - 쓰기 함수 10개: `qz_create_profile`, `qz_create_contest`, `qz_save_source`, `qz_add_question`, `qz_update_question`, `qz_approve_question`, `qz_start_attempt`, `qz_save_response`, `qz_submit_attempt`, `qz_record_leave`
  - 읽기 함수 5개: `qz_setter_questions`(그 대회의 출제자만), `qz_attempt_questions`(자기 응시만, 정답 열 없음), `qz_attempt_list`(그 대회의 출제자만), `qz_my_answers`(공개 시각 전에는 정답을 NULL로 줌), `qz_leaderboard`(외부인도 실행 가능, 이메일 없음)
  - 내부 함수 6개는 `anon`·`authenticated` 모두 실행할 수 없다: `qz_assert_own_open_attempt`, `qz_assert_own_open_contest`, `qz_reveal_at`, 트리거 함수 `qz_check_approval`, `qz_lock_after_start`, `qz_lock_submitted`
- 트리거 5개가 함수 밖의 변경도 막는다(`db/schema.sql` 7절): 시작한 대회의 자료·문항·대회 고치기 금지, 승인 4조건 검사, 낸 응시의 답 고치기 금지.

### 강의 7장 방식(서버 코드가 골라 보냄): 서버가 고른다

- 화면에 쓰는 데이터는 모두 Next.js 서버 코드가 읽고 쓴다.
  - 서버 컴포넌트: 각 `page.tsx`, `Leaderboard.tsx`, `MyAnswers.tsx`
  - 서버 함수: 각 `actions.ts`
  - 라우트 처리기: `src/app/api/ai-draft/route.ts`, `src/app/auth/callback/route.ts`
  - 이 코드는 로그인한 사용자의 쿠키 세션과 publishable 키로 위 함수를 부른다(`src/lib/supabase/server.ts`).
- 브라우저용 Supabase 클라이언트(`src/lib/supabase/client.ts`)는 로그인 화면에서 로그인 요청에만 쓴다(`src/app/login/LoginForm.tsx`).
- 출제자 영역(자료, 문항, 정답, 응시 목록)은 서버가 그 대회의 출제자일 때만 그린다(`src/app/contests/[id]/page.tsx`의 `SetterArea`).
- 응시 영역은 응시자에게만 그린다(같은 파일의 `PlayerArea`).
- 오픈라우터 키(`OPENROUTER_API_KEY`)는 `server-only` 파일 `src/lib/ai/openrouter.ts`에서만 읽는다. `NEXT_PUBLIC_` 접두어가 없다.
- 앱 코드는 Supabase secret 키를 쓰지 않는다. `src`에서 `secret`, `service_role`, `SECRET`을 찾으면 하나도 나오지 않는다(`grep -rn "secret|service_role|SECRET" src` 출력 없음).

### 왜 함께 쓰는가(`docs/DESIGN.md` 결정 1의 까닭)

1. publishable 키는 브라우저에 공개되는 값이다. 서버 코드로만 막으면 같은 키로 DB에 직접 보낸 요청을 막지 못한다. 공고 2.4절 「규칙에서 금지한 요청은 서버나 DB가 막아야 함」을 지키려고 DB를 마지막 방어선으로 둔다.
2. RLS는 행 단위라 `correct_choice` 열만 숨길 수 없다. AI 호출도 서버에서 해야 한다. 그래서 열을 골라 내보내는 함수와 서버 코드 계층이 필요하다.
3. 쓰기를 함수로만 허용하면 「누구도 남의 답안, 점수, 역할을 변경할 수 없고, 자기 것도 마찬가지임」(2.3절 5번)을 테이블 권한으로 지킬 수 있다.

### 실제 요청으로 확인한 것

- `report/evidence-01-rls.md`: publishable 키만으로 보낸 `qz_questions` 읽기와 `qz_contests` 쓰기가 `401` `42501`로 막힘.
- `report/evidence-05-security.md` 1번: 로그인하지 않은 사람이 공개 전 정답을 읽는 요청 5개가 모두 `401` `42501`로 막힘.
- 같은 파일 2·5·6번(로그인한 응시자 세션으로 보내는 요청)은 2026-12-10에 보냈다. 다른 응시자의 답안 읽기는 본인 행만 돌아왔고(각 `0행`), 점수·역할·제출 시각 바꾸기는 모두 `403` `42501`로 막힘.
- 같은 파일 3·4번(출제자 세션이 있어야 보낼 수 있는 요청)은 보내지 않았다.

## DB 구조(2.7.3항 목록과 다른 곳)

- 대상: 실제 DB에서 내보낸 `db/schema.sql`. 테이블 7개, 정책 6개, 함수 21개, 트리거 5개가 있다.
- **2.7.3항 테이블·열 이름을 바꾼 곳**: 없음. 2.7.3항의 테이블 5개와 그 열이 모두 철자 그대로 있다. 열을 다른 테이블로 옮기지도 않았다(`qz_profiles.role` 포함).
- **더한 테이블과 열**: 아래 표에서 **굵게** 적은 것이 2.7.3항 목록에 없어서 더한 것이다. 테이블과 열은 `db/schema.sql`의 `create table` 순서대로다.

| 테이블 | 열 | 더한 까닭 |
|---|---|---|
| `qz_profiles` | `user_id`, `display_name`, `role`, **`created_at`** | 만든 시각 |
| `qz_contests` | `id`, `setter_id`, `title`, `starts_at`, `ends_at`, **`created_at`** | 만든 시각 |
| **`qz_contest_sources`**(더한 테이블) | **`contest_id`**, **`source_text`**, **`updated_at`** | 대회의 자료(2.5절 4번). 문항과 나누어 출제자만 읽게 함 |
| `qz_questions` | `id`, `contest_id`, `body`, `choices`, `correct_choice`, `approved`, **`criterion`**, **`evidence`**, **`evidence_source`**, **`origin`**, **`created_at`** | 판단 기준·근거 문장·근거의 출처(2.5절 4번), 손으로 넣은 것인지 AI 초안인지(`manual`/`ai`) |
| `qz_attempts` | `id`, `contest_id`, `player_id`, `started_at`, `submitted_at`, `score`, **`is_late`**, **`leave_count`** | 지각 제출 기록(2.2절 5번), 화면을 벗어난 횟수(2.2절 8번) |
| **`qz_attempt_items`**(더한 테이블) | **`attempt_id`**, **`question_id`**, **`position`**, **`choice_order`** | 응시마다 섞은 문항 순서와 선택지 순서(2.2절 7번). 새로 고쳐도 같은 순서 |
| `qz_responses` | `attempt_id`, `question_id`, `choice` | 더한 열 없음 |

- `qz_attempt_items.position`은 SQL 예약어라 `db/schema.sql`에 `"position"`으로 적혀 있다.
- 주요 제약
  - 대회 길이 6분~24시간: `qz_contests_length_chk`
  - 한 대회에 한 번만 응시: `qz_attempts_once UNIQUE (contest_id, player_id)`
  - 선택지 4개: `qz_questions_choices_check`
  - 정답·고른 답은 1~4: `qz_questions_correct_choice_check`, `qz_responses_choice_check`
- **적용 이력**(마이그레이션 파일 이름이 Supabase에 기록된 적용 번호다)

| 적용 번호 | 파일 | 내용 |
|---|---|---|
| `20261204183510` (2026-12-05 KST) | `supabase/migrations/20261204183510_qz_init.sql` | 테이블 7개, 제약, 인덱스, 권한, RLS 정책, 트리거, 함수 6개(`qz_reveal_at`, `qz_leaderboard`, `qz_setter_questions`, 트리거 함수 3개) |
| `20261207035438` | `…_qz_create_profile.sql` | `qz_create_profile` |
| `20261207051110` | `…_qz_create_contest.sql` | `qz_create_contest` |
| `20261207070657` | `…_qz_question_functions.sql` | `qz_save_source`, `qz_add_question`, `qz_update_question`, `qz_approve_question`, `qz_assert_own_open_contest` |
| `20261207093042` | `…_qz_attempt_functions.sql` | `qz_start_attempt`, `qz_attempt_questions`, `qz_save_response`, `qz_submit_attempt`, `qz_record_leave`, `qz_attempt_list`, `qz_assert_own_open_attempt` |
| `20261207094934` | `…_qz_my_answers.sql` | `qz_my_answers` |

- 테이블 구조는 2026-12-05에 적용한 뒤 바꾸지 않았다. 그 뒤로는 함수만 더했다. 함수를 더할 때마다 `db/schema.sql`을 실제 DB에서 다시 내보냈다(파일 머리 주석에 날짜별로 적힘).

## 앱 화면의 구성

`src/app`의 라우트와 화면 코드를 읽고 적었다.

### 화면 목록

| 화면 | 주소 | 누가 | 하는 일 |
|---|---|---|---|
| 첫 화면 | `/` | 모두 | 대회 목록(시작 전·진행 중·끝난 대회를 모두, 상태와 한국 시각 함께). 출제자에게는 「대회 개최」 링크 |
| 로그인 | `/login` | 모두 | 이메일·비밀번호 로그인, 「깃허브로 로그인」 |
| 역할 선택 | `/onboarding` | 역할이 없는 로그인 사용자 | 출제자/응시자와 표시 이름을 처음 한 번 고름 |
| 대회 개최 | `/contests/new` | 출제자 | 대회 이름, 시작·종료 시각(한국 시각) 저장 |
| 대회 화면 | `/contests/[id]` | 모두(보이는 영역은 사람마다 다름) | 시작·종료 시각과 상태, 출제자 영역, 응시 영역, 순위표 |
| 응시 화면 | `/contests/[id]/attempt` | 응시를 시작한 응시자 | 그 응시의 문항 전체, 선택지, 제출 |

대회 화면에서 사람마다 보이는 영역:

- **그 대회의 출제자**: 출제자 영역(자료 → AI 초안 → 문항 넣기 양식 → 결과 안내 → 문항 카드 목록)과 응시 목록(응시자, 시작 시각, 제출 여부, 점수, 화면을 벗어난 횟수)
- **응시자**: 응시 영역. 응시 전이면 「응시 시작」, 시작만 했으면 「이어 풀기」, 냈으면 「응시 화면 보기」와 내 답안(내 점수, 문항별로 내가 고른 선택지, 공개 시각 뒤에는 정답과 맞음/틀림)
- **로그인하지 않은 사람**: 「응시하려면 로그인하세요.」
- **모두**: 순위표(제한 시간 안에 낸 응시만, 순위·이름·점수·걸린 시간(초))

### 사용 순서

1. **로그인**: 머리글의 「로그인」 → `/login`에서 이메일·비밀번호 또는 깃허브로 로그인 → 첫 화면(`/`)으로 간다.
2. **역할 선택**: 역할이 없는 로그인 사용자는 `/login`, `/auth/…` 말고 어느 화면을 열어도 `/onboarding`으로 간다(`src/proxy.ts`). 출제자/응시자와 표시 이름을 골라 「정하기」를 누르면 첫 화면으로 간다. 이미 정했으면 다시 고를 수 없다.
3. **출제자**
   1. 첫 화면의 「대회 개최」 → 대회 이름, 시작·종료 시각을 넣고 「저장」 → 만든 대회 화면으로 간다.
   2. 대회 화면의 출제자 영역에서 자료를 넣고 「자료 저장」을 누른다.
   3. 문항은 두 가지 방법으로 넣는다. 둘 다 초안으로 저장된다.
      - 「AI로 문항 초안 만들기」를 누른다(자료 칸의 글로 초안 1개를 만든다).
      - 문항 넣기 양식(본문, 선택지 4개, 정답, 판단 기준, 근거 문장, 근거의 출처)을 채우고 「저장(초안)」을 누른다.
   4. 문항 카드의 「승인」을 누른다. 「고치기」를 누르면 그 문항이 양식에 채워진다. 승인한 문항도 내용을 바꿔 저장하면 다시 초안이 된다(트리거 `qz_check_approval`).
   5. 시작 시각이 지나면 자료·문항 칸과 단추가 사라지고, 응시 목록에서 응시마다 화면을 벗어난 횟수를 본다.
4. **응시자**
   1. 첫 화면에서 대회를 고른다 → 대회 화면의 「응시 시작」 → 응시 화면으로 간다.
   2. 모든 문항의 선택지를 누른다(누를 때마다 저장된다) → 「답안 제출」을 누른다.
   3. 대회 화면으로 돌아가면 내 답안에 내 점수와 고른 선택지가 보인다. 정답은 종료 시각 + 5분 뒤에 보인다. 순위표도 같은 화면에 있다.
5. **외부인(로그인하지 않음)**: 첫 화면의 대회 목록 → 대회 화면에서 시작·종료 시각과 순위표를 본다.

### 각 화면의 안내

- **결과 안내(`result`)**: 대회 개최 화면, 대회 화면, 응시 화면에 보인다. 글의 첫 낱말로 결과를 알린다.
  - 「저장: …」, 「승인: …」: 자료·문항 저장, 승인
  - 「제출: 답안을 냈음. 점수 N점(맞힌 문항 수), 걸린 시간 S초」
  - 「지각: 제한 시간 5분이 지난 뒤 냈으므로 지각 제출로 기록함(0점, …)」
  - 「막힘: …」: 규칙에 어긋난 요청. 예: 출제자가 아닌 사람의 대회 개최, 이미 낸 응시
  - 「실패: AI 초안을 만들지 못함(…). 아래 「문항 넣기」 칸에 … 직접 넣고 「저장(초안)」을 누르세요.」
- **대회 개최 화면**: 「대회 길이는 6분 이상 24시간 이하입니다.」 시각 칸 이름에 「(한국 시각)」을 붙였다.
- **역할 선택 화면**: 「처음 한 번만 고릅니다. 정한 역할은 바꿀 수 없습니다.」
- **출제자 영역**
  - 자료 칸: 「근거 문장은 이 글에서 그대로 따와야 승인할 수 있습니다」
  - 문항 목록 위: 「문항 N개 가운데 승인 M개(응시는 승인한 문항이 5~20개일 때만 시작할 수 있습니다)」
  - 시작한 대회: 「시작 시각이 지난 대회는 자료와 문항을 고치거나 승인할 수 없습니다.」
- **응시 시작 단추 옆**: 「한 대회에 한 번만 응시할 수 있고, 시작하면 제한 시간 5분이 흐릅니다.」
- **응시 화면**
  - 「제한 시간은 모든 응시자에게 같은 5분입니다(서버 시각 기준).」와 남은 시간
  - 시간이 지나면: 「제한 시간이 지났습니다. 지금 내도 접수되지만 지각 제출(0점)로 기록됩니다.」 문항과 제출 단추는 그대로 남는다.
  - 「응시 화면을 N번 벗어났습니다. 이 횟수는 출제자에게 보입니다.」
- **내 답안**: 공개 전에는 「정답은 (공개 시각)(한국 시각, 종료 시각 + 5분) 뒤에 보입니다.」
- **순위표**: 「제한 시간(5분) 안에 낸 응시만 보입니다. 지각 제출과 아직 내지 않은 응시는 빠집니다.」
- **로그인 실패**: 「로그인에 실패했습니다. 이메일과 비밀번호를 확인해 주세요.」 깃허브 로그인이 실패하면 `/login`으로 돌아와 「깃허브 로그인에 실패했습니다. 다시 시도해 주세요.」

### 되돌아가는 방법

- **첫 화면으로**: 모든 화면 머리글 왼쪽의 「공정한 온라인 퀴즈 대회」 링크(`src/app/layout.tsx`)
- **응시 화면에서 대회 화면으로**: 화면 위 안내 글 끝의 「대회 화면으로」 링크
- **대회 화면에서 응시 화면으로 다시**: 시작만 했으면 「이어 풀기」, 냈으면 「응시 화면 보기」. 새 응시를 만들지 않고 같은 응시, 같은 문항 순서로 열린다.
- **문항 고치기를 그만둘 때**: 양식 위의 「고치기 그만두기」. 양식이 비워지고 문항은 그대로다.
- **로그아웃**: 로그인하면 머리글 오른쪽에 「로그아웃」이 있다. 누르면 첫 화면으로 간다.
- **로그인 화면으로**: 로그인하지 않았으면 머리글 오른쪽의 「로그인」 링크. 로그인이 필요한 `/contests/new`를 열면 `/login`으로 간다.

## 마감까지 해결하지 못한 문제

- 2026-12-14 현재 알고 있는 문제: 없음.
- 아직 실제 요청으로 확인하지 않은 것(문제가 있다는 뜻은 아니다)
  - 출제자 세션이 있어야 보낼 수 있는 허점 점검(`report/evidence-05-security.md` 3·4번)
- 나중에 문제가 생기면 그때 여기에 더한다.
