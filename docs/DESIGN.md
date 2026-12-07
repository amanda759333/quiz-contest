<!-- 작성일시: 2026-12-03 19:43 (KST) -->

# 설계: 공정한 온라인 퀴즈 대회 웹 앱

- 바탕 문서: `docs/PRD.md`, `docs/기말 과제 공고 261204.pdf`(이하 「공고」). 나머지 내용은 11/27 공고와 같음 (12/04 공고 머리말)
- 근거 표기: 공고의 절·항과 번호. 번호 없는 불릿은 첫 몇 낱말로 적는다(공고 3.3절 5번 가.의 방식).
- 이 문서의 결정은 구현 전 설계다. 실제로 막히는지는 `docs/TEST-PLAN.md`의 시험으로 확인한다. 이 문서는 어떤 것도 「확인했다」고 주장하지 않는다.

## 0. 설계의 전제

공고 4.1절 3번에 따라 Supabase 프로젝트 주소와 publishable 키를 제출한다. 따라서 채점자(또는 누구든)는 우리 Next.js 서버를 거치지 않고 Supabase REST(PostgREST)와 RPC에 직접 요청을 보낼 수 있다고 가정한다. 허점 점검도 「요청을 보내거나 저장소를 점검」한다(3.1.1항 「앱 허점 점검」 불릿).

→ 이 설계의 모든 금지 규칙은 **DB에서 막히는 것**을 기준으로 삼는다. 화면에서 단추를 숨기는 것은 표시일 뿐이다(2.4절 「규칙에서 금지한 요청은」 불릿).

## 1. 결정 사항

### 결정 1. 접근 제한 방식: 두 방식을 함께 쓴다

**결정**
- 로그인은 Supabase Auth로 한다. 깃허브 로그인과 채점용 이메일·비밀번호 로그인을 둔다(2.7.1항 「로그인은」 불릿).
- DB(강의 8장 방식)
  - 모든 `qz_` 테이블에 RLS를 켠다.
  - `anon`·`authenticated` 역할에서 테이블 쓰기 권한(INSERT/UPDATE/DELETE)을 모두 회수한다.
  - 쓰기는 모두 `SECURITY DEFINER` RPC 함수로만 한다. 함수 안에서 `auth.uid()`와 서버 시각으로 규칙을 검사한다.
  - 읽기는 RLS 정책을 통과한 행만 되고, 남에게 보여야 하는 값은 열을 골라 돌려주는 RPC 함수로만 내보낸다.
- 서버(강의 7장 방식)
  - Next.js 서버 코드(Server Component, Server Action, Route Handler)가 로그인한 사용자의 세션으로 위 RPC를 부른다.
  - 그 사용자에게 필요한 값만 골라 화면으로 보낸다.
  - 오픈라우터 키는 서버 코드에만 있다.

**까닭**
1. publishable 키는 브라우저에 공개되는 값이다(4.1절 3번). 서버 코드만으로 막으면(7장 방식만), 같은 키로 DB에 직접 보낸 요청은 막지 못한다. 「규칙에서 금지한 요청은 서버나 DB가 막아야 함」(2.4절)을 지키려면 DB가 최종 방어선이어야 한다.
2. RLS만 쓰면(8장 방식만) 행 단위로만 거를 수 있어 결정 2의 열 단위 문제가 남는다. 또 AI 호출은 서버에서 해야 한다(2.7.1항 「오픈라우터 키」 불릿). 그래서 서버 코드 계층도 필요하다.
3. 쓰기를 함수로만 허용하면 「누구도 남의 답안, 점수, 역할을 변경할 수 없고, 자기 것도 마찬가지임」(2.3절 5번)을 테이블 권한으로 보장할 수 있다. 점수·역할·이탈 횟수 같은 열을 사용자가 PATCH로 바꿀 길이 없다.
4. 앱 런타임에서는 Supabase secret 키를 쓰지 않는다.
   - 남의 `display_name`이 필요한 순위표도 `SECURITY DEFINER` 함수가 필요한 열만 돌려주므로 secret 키가 필요 없다.
   - 쓰지 않는 키는 샐 수도 없다(2.7.1항 「오픈라우터 키」 불릿, 3.2절 3번).

### 결정 2. `correct_choice`가 정답 공개 시각 전에 새지 않게 하는 방법

**문제**
- 브라우저가 publishable 키로 `qz_questions`를 직접 조회할 수 있으면, RLS는 행 단위라 `correct_choice` 열만 숨길 수 없다.
- Postgres 열 권한(GRANT SELECT(열))은 사용자별이 아니라 역할별이다. 같은 `authenticated` 역할인 출제자와 응시자를 열 권한으로 나눌 수 없다.

**결정**
1. `qz_questions`의 행은 **그 대회의 출제자에게만** 보인다.
   - RLS SELECT 정책: `exists (select 1 from qz_contests c where c.id = contest_id and c.setter_id = auth.uid())`
   - `anon`에게는 테이블 SELECT 권한 자체를 주지 않는다.
   - 응시자와 외부인은 `qz_questions`에서 행을 하나도 읽을 수 없다. 그러니 숨길 열이 남지 않는다.
2. 응시자에게 문항을 보여 줄 때는 `qz_attempt_questions(attempt_id)` 함수만 쓴다.
   - `SECURITY DEFINER` 함수다.
   - 돌려주는 열은 위치, 문항 id, 본문, 섞은 순서의 선택지(글과 원래 번호)뿐이다. `correct_choice`, 판단 기준, 근거 문장, 근거의 출처는 열 목록에 아예 없다.
3. 내 답안 화면은 `qz_my_answers(contest_id)` 함수만 쓴다.
   - `now() >= qz_reveal_at(contest)`일 때만 `correct_choice`와 맞고 틀림을 채운다. 그 전에는 NULL이다(2.3절 1번·2번).
4. 대회의 자료(`source_text`)는 `qz_contests`가 아닌 별도 테이블 `qz_contest_sources`에 두고, 출제자에게만 보이게 한다.
   - 까닭: `qz_contests`는 외부인도 읽어야 한다(2.1절 「사용자별 역할은」 불릿).
   - 근거 문장은 자료에서 그대로 따온 문장이다(2.5절 3번). 자료가 공개되면 응시 중 답의 근거를 그대로 볼 수 있다. 「참고 문서 열람」이 공정한 대회를 해친다는 1.2절 「앱은 허점이 없어야 함」 불릿에도 걸린다.
5. 서버 코드도 응시자·외부인에게 보내는 응답(RSC 페이로드, Route Handler JSON)에 `correct_choice`를 담지 않는다.
   - 위 함수들이 그 열을 돌려주지 않으므로 서버 코드가 실수로 넣을 값 자체가 없다.

**까닭**
- 2.3절 1번: 「그 전에는 그 대회의 출제자 말고는 누구도 정답을 볼 수 없음」
- 3.1.1항 예: 「로그인하지 않은 사람이 정답 공개 시각 전에 정답을 읽으려 하면 막는가」
- 열을 숨기는 대신 행 전체를 출제자만 보게 했다. 응시자용 데이터는 정답 열이 없는 함수로만 꺼낸다. 이렇게 하면 열 권한이 역할별이라는 한계를 피한다.
- `correct_choice`는 2.7.3항의 이름 그대로 `qz_questions`에 둔다(2.7.2항 「목록에 있는 테이블과 열의 이름은 그대로 써야 함」).

### 결정 3. 문항 순서와 선택지 순서 섞기: 순서를 저장한다(seed는 저장하지 않음)

**결정**
- 응시를 시작하는 함수 `qz_start_attempt` 안에서 그 대회의 승인한 문항을 섞는다. 문항마다 선택지 순서도 섞는다.
- 결과를 `qz_attempt_items`에 행으로 저장한다.
  - `position`: 이 응시에서 보이는 순서(1부터)
  - `choice_order`: 보이는 자리 k에 놓일 **원래 선택지 번호**의 배열. 예: `{3,1,4,2}`는 첫 자리에 원래 3번 선택지를 둔다는 뜻이다.
- 화면은 `qz_attempt_items`를 `position` 순으로 읽어 그린다. 새로고침해도, 다시 들어와도 같은 행을 읽으므로 같은 순서가 나온다(2.2절 4번·7번).
- 각 `answer-choice`에는 원래 선택지 번호를 값으로 단다.
  - 응시자가 고른 값은 원래 번호 그대로 서버에 간다.
  - `qz_responses.choice`에는 섞기 전 번호가 저장된다(2.7.3항 `choice` 설명).
  - `correct_choice`도 섞기 전 번호다(2.7.3항). 채점은 `r.choice = q.correct_choice`의 단순 비교로 한다.
  - 원래 번호를 브라우저가 알아도 정답에 관한 정보는 없다. 정답 번호는 브라우저로 가지 않는다(결정 2).
- 섞기는 DB 안에서 `order by random()`으로 한다. 순서는 서버가 정하고, 브라우저가 순서를 보내는 길은 없다.

**까닭(순서 저장 대 seed 저장)**
- 순서를 저장하면 「그 응시에 나온 문항이 무엇인가」가 DB에 확정된다.
- `qz_responses`가 `(attempt_id, question_id)`로 `qz_attempt_items`를 참조하게(복합 FK) 할 수 있다. 그 응시에 나오지 않은 문항에 답을 넣는 요청을 DB 제약이 막는다.
- seed 방식은 같은 난수 생성기를 서버와 DB, 화면 어디서나 똑같이 다시 구현해야 한다. 코드가 바뀌면 순서가 달라질 위험도 있다.
- 저장 비용은 응시당 문항 최대 20행(2.2절 3번)이라 작다.

### 결정 4. 한 대회에 한 번만 응시: 유일 제약 + 원자적 INSERT

**결정**
- `qz_attempts`에 `UNIQUE (contest_id, player_id)` 제약을 둔다.
- `qz_start_attempt(contest_id)` 함수의 흐름
  1. 먼저 `(contest_id, player_id = auth.uid())`의 기존 응시를 읽는다.
     - 미제출이면 시각 검사 없이 그 응시를 돌려준다(이어 풀기). 제한 시간이나 종료 시각이 지났어도 같다(2.2절 5번 「제한 시간이 지난 뒤 응시 화면에 다시 들어와도」).
     - 제출했으면 「막힘: 이미 응시함」 예외를 낸다.
  2. 기존 응시가 없을 때만 새 응시 조건을 검사한다: 역할이 `player`인가, 자기 대회가 아닌가, `starts_at <= now() < ends_at`인가, 승인 문항 수가 5~20인가(2.2절 3번).
  3. `INSERT ... ON CONFLICT (contest_id, player_id) DO NOTHING RETURNING id`
  4. 행이 생겼으면 같은 트랜잭션에서 `qz_attempt_items`를 만들고 새 응시를 돌려준다.
  5. 행이 생기지 않았으면(동시에 들어온 다른 요청이 먼저 만듦) 1번처럼 기존 응시를 읽어 돌려준다.
- 동시에 두 요청이 와도 유일 제약이 DB에서 두 번째 INSERT를 막는다. 응시는 하나만 생기고, 두 요청 모두 같은 응시를 받는다.
- 화면에서는 미제출 응시가 있으면 `start-attempt` 대신 표지 없는 「이어 풀기」 단추를 보인다(2.6.6항 `start-attempt` 불릿). 제한 시간이나 종료 시각이 지나도 미제출이면 이 단추를 보인다(2.2절 5번). 서버도 위 함수로 같은 응시를 돌려준다.

**까닭**
- 2.2절 4번: 「응시자는 한 대회에 한 번만 응시할 수 있음」, 「응시를 시작한 뒤 답안을 제출하지 않았어도 다시 응시할 수 없음」, 「새 응시가 아니라 같은 응시를 이어 풀게 해야 함」
- 「먼저 SELECT로 있는지 보고 없으면 INSERT」하는 방식은 두 요청이 동시에 SELECT를 통과하면 응시가 둘 생긴다. 유일 제약만이 동시성에서도 보장한다.
- 2.1절 「출제자는 자기가」 불릿: 역할 검사와 자기 대회 검사를 함수 안에 둔다.

### 결정 5. 시간 판정

**결정**
- **기준 시각**
  - 모든 판정은 DB의 `now()`(트랜잭션 시작 시각, `timestamptz`)로 한다.
  - `started_at`과 `submitted_at`은 함수가 `now()`로 채운다. 브라우저가 보낸 시각을 받는 매개변수는 없다(2.2절 5번 「시간은 서버 시각을 기준으로 함」).
- **지각 판정**
  - 제출 함수 `qz_submit_attempt`는 제한 시간이 지났다는 까닭으로 제출을 거부하지 않는다. 미제출인 자기 응시면 언제든 받는다(2.2절 5번). 이미 제출한 응시면 「막힘: 이미 냈음」 예외를 낸다(2.2절 4번, 결정 9).
  - 흐름: ① 답을 저장한다 → ② 서버가 `submitted_at = now()`를 넣는다 → ③ `is_late = (submitted_at - started_at) > interval '5 minutes'`로 정한다 → ④ 점수를 정한다. 브라우저는 시각도, 지각 여부도 보내지 않는다.
  - 지각이면 `score = 0`, 아니면 맞힌 문항 수다(2.2절 5번·6번).
  - 지각이어도 제출은 접수한다. 화면은 「지각: …」을, 아니면 「제출: …」을 `result`에 보인다(2.2절 5번, 2.6.6항).
  - 제한 시간 5분은 상수 하나로 DB 함수에만 둔다(2.2절 5번 「모든 응시자에게 공통적으로 5분임」).
- **종료 시각 이후의 제출**: 종료 시각 전에 시작한 응시는 종료 시각이 지나도 제출 함수가 받는다. 제출 판정에 `ends_at`을 쓰지 않는다(2.2절 5번).
- **문제 풀이에 걸린 시간**: `floor(extract(epoch from submitted_at - started_at))::int`. 초 단위이고 소수점 아래는 버린다(2.2절 6번).
- **정답 공개 시각**
  - SQL 함수 `qz_reveal_at(ends_at) = ends_at + interval '5 minutes'`로 한 곳에서 계산한다(2.3절 1번).
  - 저장 생성 열로 두지 않는다. `timestamptz + interval`이 IMMUTABLE이 아니어서 생성 열에 쓸 수 없기 때문이다.
- **대회 시각 입력**: 시작 시각 칸(`contest-starts`)과 종료 시각 칸(`contest-ends`)은 `datetime-local` 칸으로 한다(2.6.10항).
  - 서버는 오프셋이 없는 값(`2026-12-15T09:00`)을 한국 시각(+09:00)으로 해석한다. Vercel 서버의 시간대(UTC)에 기대지 않고 문자열에 `+09:00`을 붙여 해석한다.
  - 오프셋이 있는 값(`2026-12-15T09:00:00+09:00`)은 그 오프셋대로 해석한다.
  - 화면에 보이는 시각은 모두 `Asia/Seoul`로 표시한다.
- **대회 시각 규칙**
  - 대회 길이: `CHECK (ends_at - starts_at between interval '6 minutes' and interval '24 hours')` 제약(2.2절 3번)
  - 시작 시각이 지금 이후인지는 `now()`가 들어가 CHECK로 쓸 수 없다. 대회를 만들고 고치는 함수와 트리거가 검사한다(2.2절 3번).
- **시작 뒤 변경 잠금**: 트리거 `qz_lock_after_start`가 막는다(2.2절 3번).
  - `qz_questions`의 INSERT/UPDATE/DELETE: 그 대회의 `starts_at <= now()`이면 예외를 낸다. 승인과 승인 취소도 UPDATE라 함께 막힌다.
  - `qz_contests`의 `starts_at`·`ends_at` 변경: `OLD.starts_at <= now()`이면 예외를 낸다.
  - `qz_contest_sources`의 변경도 같은 조건으로 막는다.
    - 까닭: 승인은 「근거 문장이 자료에 있는가」로 판정했다(2.5절 3번). 시작 뒤에 자료가 바뀌면 그 판정의 바탕이 바뀐다.
- **화면의 남은 시간 표시**: 서버가 준 `started_at`과 서버 현재 시각의 차이로 계산한 표시일 뿐이다. 판정에는 쓰지 않는다.
  - 남은 시간이 0이 되어도 문항을 가리거나, 선택지를 막거나, 제출 단추를 없애거나, 다른 화면으로 보내지 않는다(2.2절 5번, 결정 9).

### 결정 6. 순위표

**결정**
- `qz_leaderboard(contest_id)` 함수(`SECURITY DEFINER`)가 순위표 데이터를 돌려준다. `anon`과 `authenticated` 모두에게 실행 권한을 준다(2.3절 4번 「외부인도 순위표는 볼 수 있어야 함」).
- 돌려주는 열은 `rank`, `display_name`, `score`, `elapsed`뿐이다. 이메일은 이 함수가 읽지 않는다. `qz_profiles`에는 이메일 열이 없고, `auth.users`는 참조하지 않는다(2.3절 4번 「순위표에는 이메일을 보이지 말아야 함」).
- 대상 행: `submitted_at is not null and is_late = false`. 지각 제출과 미제출은 빠진다(2.3절 4번).
- 순위: `rank() over (order by score desc, elapsed asc)`
  - 점수와 elapsed가 모두 같을 때만 같은 순위가 된다(2.3절 4번).
  - `rank()`는 같은 순위 다음을 인원만큼 건너뛴다(1, 1, 3). `dense_rank()`는 쓰지 않는다(2.3절 4번 「다음 순위는 그 인원만큼 건너뜀」).
- 화면의 `rank`, `score`, `elapsed`에는 숫자만 넣는다. 「점」, 「초」 같은 단위는 표 머리글에만 쓴다(2.6.8항).
- 다른 응시자의 점수는 이 함수로만 보인다. `qz_attempts`의 RLS는 남의 행을 보이지 않는다(2.3절 3번 「다른 응시자의 점수는 순위표로만 봄」).

### 결정 7. 화면 이탈 횟수 기록

**결정**
- **저장 위치**: `qz_attempts.leave_count int not null default 0 check (leave_count >= 0)`
- **기록 경로**
  1. 응시 화면의 브라우저 코드가 `visibilitychange`(hidden)와 `window`의 `blur`를 감지한다.
     - 「나가 있음」 상태 깃발로 한 번 나갈 때 1회만 센다. 돌아오면(`visible`/`focus`) 깃발을 푼다.
     - 다른 탭과 다른 창을 모두 잡는다(2.2절 8번 「다른 탭이나 창으로 옮겨 감」).
  2. 브라우저 코드는 Server Action을 부른다. Server Action은 사용자 세션으로 `qz_record_leave(attempt_id)` RPC를 부른다.
  3. `qz_record_leave`는 다음을 검사한 뒤 `leave_count = leave_count + 1`만 한다.
     - `player_id = auth.uid()`인가
     - 미제출인가(`submitted_at is null`)
  4. 함수는 갱신된 횟수를 돌려준다. 응시 화면은 「응시 화면을 N번 벗어났습니다. 이 횟수는 출제자에게 보입니다.」를 보인다(2.2절 8번). 이 글에는 채점용 표지를 붙이지 않는다. 공고 2.6절 표지 목록에 없기 때문이다(2.6절 「아래 이름을」 불릿).
- **남이 바꾸지 못하게 막는 방법**
  - `qz_attempts`에 `anon`·`authenticated`의 UPDATE 권한이 없다. PATCH 요청은 권한 단계에서 거부된다(결정 1).
  - 횟수를 바꾸는 길은 `qz_record_leave`뿐이다. 이 함수는 자기 응시만, 1씩 늘리기만 한다. 값을 매개변수로 받지 않으므로 남의 횟수를 바꾸거나 자기 횟수를 줄이거나 임의 값으로 정할 수 없다.
- **보는 사람**
  - 출제자: `qz_attempt_list(contest_id)` 함수로 자기 대회의 응시 목록과 각 `leave-count`를 본다. 함수 안에서 `setter_id = auth.uid()`를 검사한다(2.2절 8번, 2.6.1항).
  - 응시자: 자기 응시의 횟수만 본다.
- **한계(공고가 인정한 범위)**: 응시자가 이벤트 전송 자체를 막으면 기록되지 않는다. 앱은 이탈을 막지 않고 기록만 하며(2.2절 8번), 다른 기기의 검색은 웹 앱이 알 수 없다(1.2절 「앱은 검색할 기회를」 불릿). 이 한계는 보고서의 「해결하지 못한 문제」 후보로 남긴다.

### 결정 8. 그 밖의 규칙을 지키는 방법

- **역할 결정과 고정**(2.1절 「사용자의 역할」 불릿)
  - 채점용 계정 5개는 DB에서 역할을 정한다(4.2절 1번).
  - 깃허브로 처음 로그인한 사용자는 「첫 로그인 뒤 화면」(`/onboarding`)에서 역할과 `display_name`을 고른다.
  - `qz_create_profile(role, display_name)`은 프로필이 없을 때만 INSERT한다.
  - `qz_profiles`에는 UPDATE 권한과 UPDATE 함수가 없다. 역할은 처음 정한 뒤 바꿀 수 없다(2.3절 5번).
- **출제자 전용 쓰기**(2.2절 1번): 대회·문항·자료 함수는 모두 `role = 'setter'`이고 `setter_id = auth.uid()`인지 검사한다.
- **초안과 승인**(2.2절 2번, 2.5절 3번)
  - 문항은 언제나 `approved = false`로 들어간다.
  - 승인은 `qz_approve_question(question_id)`로만 한다. 트리거 `qz_check_approval`이 `approved`가 true로 바뀔 때마다 아래를 다시 검사한다. 함수에 버그가 있어도 DB가 막도록 하기 위해서다.
    - 본문이나 선택지에 「가장」, 「최초」, 「최고」, 「제일」, 「최대」, 「최소」가 있으면 `criterion`이 비어 있지 않아야 한다.
    - `evidence`가 비어 있지 않고, 그 대회 `source_text`의 부분 문자열이어야 한다. 줄바꿈(CRLF와 LF)만 맞추고, 그 밖에는 글자 그대로 비교한다.
    - `evidence_source`가 비어 있지 않아야 한다.
    - 선택지 4개가 앞뒤 공백을 뺀 값으로 서로 달라야 하고, 비어 있지 않아야 한다.
  - 문항 내용(본문, 선택지, 정답, 판단 기준, 근거, 출처)을 고치면 트리거가 `approved = false`로 되돌린다. 승인한 뒤 내용을 바꿔 검사를 피하는 길을 막는다.
  - 승인 취소 단추는 두지 않는다. 공고는 「두면」 다른 표지를 붙이라고만 했고(2.6.5항), 요구하지 않았다.
- **AI 초안**(2.5절 1번·2번, 2.6.4항)
  - `ai-draft`는 Route Handler `/api/ai-draft`를 부른다. 서버는 출제자·대회 소유·시작 전인지 확인한 뒤 오픈라우터를 호출한다.
  - 만든 초안은 `qz_add_question`으로 `origin = 'ai'`, `approved = false`로 넣는다.
  - 실패하면 「실패: …」를 `result`에 보이고, 손으로 넣는 칸을 안내한다.
- **제출한 답안 잠금**(2.2절 4번, 2.3절 5번): 트리거 `qz_lock_submitted`가 막는다.
  - 대상: `qz_responses`의 INSERT/UPDATE/DELETE
  - 조건: 그 응시가 제출된 뒤(`submitted_at is not null`)이면 예외를 낸다.
  - 제출 전 선택은 `qz_save_response`로 저장한다. 새로고침 뒤 이어 풀 때 고른 답이 남는다.
- **응시 시작 조건**(2.2절 3번): `qz_start_attempt`가 `starts_at <= now() < ends_at`이고 승인 문항 수가 5개 이상 20개 이하일 때만 시작한다.
- **막힘 표시**(2.4절): 함수는 금지된 요청에 `막힘: <사유>` 메시지로 예외를 낸다. 화면은 이를 별도 화면으로 옮기지 않고, 그 동작을 시도한 화면의 `result`에 그대로 보인다.

### 결정 9. 응시 화면 구조와 제한 시간 뒤의 처리

**결정**
- **한 화면에 전부**: 응시 화면(`/contests/[id]/attempt`)은 `qz_attempt_questions(attempt_id)`가 돌려준 그 응시의 문항 전체를 `position` 순으로 한 화면에 나열한다. 문항을 1개씩 나누거나 「다음」 단추로 넘기지 않는다(2.6.6항).
- **요소 구조**: 문항마다 `attempt-question` 요소 1개를 두고, 그 문항의 `answer-choice` 4개를 그 요소 **안에** 둔다(2.6.6항).
  ```
  <form>
    <div data-testid="attempt-question">      ← position 1
      <p>본문</p>
      <label data-testid="answer-choice"> … </label> × 4
    </div>
    <div data-testid="attempt-question">      ← position 2
      …
    </div>
    <button data-testid="submit-answers">
  </form>
  ```
- **제한 시간 뒤**(2.2절 5번)
  - 응시 화면은 언제 열어도 미제출 응시면 문항과 선택지, `submit-answers`를 그대로 보인다. 5분이 지났는지 화면이 판단해 무엇을 숨기는 코드는 두지 않는다.
  - `qz_attempt_questions`는 자기 응시인지만 검사하고 시각을 검사하지 않는다. 그래서 제한 시간이 지난 뒤 다시 들어와도 같은 문항과 같은 순서가 나온다(결정 3).
  - 제출하면 서버가 제출 시각으로 지각 여부를 정한다(결정 5 「지각 판정」). 지각이면 `result`에 「지각: …」, 아니면 「제출: …」을 보인다(2.2절 5번, 2.6.6항).
- **제출한 응시로 들어올 때**
  - 제출한 응시로 응시 화면에 들어와도 `attempt-question`과 `answer-choice`를 그대로 보인다. 응시 화면에 그 응시의 문항 전체를 1개 화면에 보여 준다는 규정에 제출 여부의 예외가 없기 때문이다(2.6.6항).
  - 이때 `result`에 「막힘: 이미 냈음」을 보인다(2.4절, 2.6.6항 `result` 예).
  - 응시 화면은 들어올 때 `qz_start_attempt`를 부르지 않고, 자기 응시를 읽은 뒤 `qz_attempt_questions(attempt_id)`로 문항을 가져온다. `qz_start_attempt`는 제출한 응시에 예외를 내므로(결정 4) 그 함수를 거치면 문항을 가져올 수 없다.
  - 재제출 요청은 서버에서 막는다. `qz_submit_attempt`는 `submitted_at is not null`이면 「막힘: 이미 냈음」 예외를 내고 아무것도 바꾸지 않는다. 답안 행 변경은 트리거 `qz_lock_submitted`도 막는다(2.2절 4번 「제출한 답안은 고칠 수 없음」, 2.4절).
- **제출 전인 응시**: 위 「제한 시간 뒤」와 결정 4대로 이어 풀게 둔다.

### 결정 10. 첫 화면의 대회 목록

**결정**
- 첫 화면은 `qz_contests`에서 대회 **전체**를 한 번에 가져온다(2.6.1항).
  - 조회: `select id, title, starts_at, ends_at from qz_contests order by starts_at`
  - 시작 전, 진행 중, 끝난 대회를 거르지 않는다. 시각으로 거르는 `where`를 두지 않는다.
  - 쪽 나누기, 「더 보기」 단추, `limit`·`range`를 두지 않는다. 대회가 50개 있어도 1개 화면에 모두 나온다.
- 대회마다 `contest-link`를 둔다(2.6.1항, 2.6.6항). 외부인도 같은 목록을 본다(`qz_contests`의 `anon` SELECT, 3.3절).

### 결정 11. 자료 저장과 초안 카드

**결정**
- **자료를 먼저 저장**(2.6.10항 「채점 프로그램은 문항을 넣기 전에」 불릿)
  - 대회 화면(S4)에서 그 대회의 출제자에게 `source-text` 칸과 `source-save` 단추를 문항 넣기 양식보다 위에 둔다.
  - `source-save`는 `qz_save_source(contest_id, source_text)`를 부른다. 이 함수는 문항이 하나도 없어도 자료를 저장한다(`qz_contest_sources`에 대회당 1행, 다시 누르면 덮어씀). 시작 전에만 된다(결정 5 「시작 뒤 변경 잠금」).
  - 순서: 대회 개최 → 대회 화면에서 자료 넣기 → `source-save` → 문항 넣기 → `question-save` → `question-approve`
  - `source-save` 단추를 두므로 「자료를 문항 저장과 함께 저장」하는 흐름은 쓰지 않는다. `question-save`는 자료를 저장하지 않는다.
  - 승인 검사(결정 8 「초안과 승인」)는 승인하는 때에 `qz_contest_sources`에 저장된 자료를 기준으로 근거 문장을 찾는다. 자료가 저장돼 있지 않으면 승인은 「막힘」이다(2.5절 3번).
- **초안 카드**(2.6.10항 「승인」 불릿)
  - 대회 화면의 출제자 영역에 그 대회의 문항을 카드 목록으로 보인다. 카드 1개 = 문항 1개다.
  - 초안 카드 1개 안에 아래를 둔다.
    - 본문: 입력 칸이 아니라 화면에 글자로 보인다(`<p>` 등).
    - 판단 기준, 근거 문장, 근거의 출처: 글자로 보인다.
    - 승인 단추 `question-approve`
    - 「고치기」 단추(표지 없음. 아래 「문항 고치기」)
  - 카드 안에는 그 문항의 본문만 둔다. 다른 초안의 본문을 두지 않는다.
  - 승인한 문항의 카드에는 `question-approve`를 두지 않는다(2.6.5항).
  - 카드 안의 글에는 `question-body`, `question-criterion`, `question-evidence`, `question-evidence-source` 표지를 붙이지 않는다. 이 표지는 문항 넣기 양식의 입력 칸에만 붙인다(2.6.4항, 2.6.5항).
  ```
  <div class="draft-card">
    <p>본문 글</p>
    <p>기준: …</p>
    <p>근거: …</p>
    <p>출처: …</p>
    <button data-testid="question-approve">승인</button>
    <button>고치기</button>
  </div>
  ```
- **양식은 화면에 1개**(2.6.10항 「채점 프로그램은 양식 1개에 문항을 채워 저장한 뒤 승인함」)
  - 대회 화면에 문항 넣기 양식은 1개만 둔다. 문항마다 양식을 만들지 않는다.
  - `question-body`, `question-choice-1`~`question-choice-4`, `question-correct`, `question-criterion`, `question-evidence`, `question-evidence-source` 표지는 그 양식의 입력 칸에만 붙인다.
  - 화면 어디에도 같은 표지를 2개 이상 두지 않는다.
- **문항 고치기**(2.2절 1번, 2.2절 3번)
  - 문항 고치기는 새 양식을 만들지 않고 위의 그 양식 1개를 다시 쓴다. 초안 카드의 「고치기」를 누르면 그 양식에 값이 채워지고, `question-save`로 저장한다.
    - 양식이 고칠 문항의 id를 들고 있으면 `question-save`는 `qz_update_question`을 부르고, 없으면 `qz_add_question`을 부른다.
  - 「고치기」 단추에는 `data-testid`를 붙이지 않는다. 공고의 표지 45개에 문항 고치기용 표지가 없다.
  - 시작 시각이 지난 대회의 문항은 고칠 수 없다. 서버에서는 `qz_update_question`의 시작 전 검사와 트리거 `qz_lock_after_start`가 막는다(결정 5 「시작 뒤 변경 잠금」).
- **저장 뒤 양식 비우기**
  - `question-save`로 저장하면 양식이 들고 있던 문항 id를 비우고 입력 칸도 비운다.
  - 비우지 않으면 다음 저장이 새 문항을 만들지 않고 방금 고친 문항을 덮어쓴다.
- **같은 양식으로 문항을 연달아 넣는 흐름**(2.2절 3번, 2.6.10항)
  - 채점 프로그램은 응시를 시작하려면 승인한 문항이 5개 이상 있어야 한다(2.2절 3번). 그래서 양식 1개에 「채우기 → `question-save` → `question-approve`」를 5번 이상 되풀이한다.
  - 저장할 때마다 초안 카드가 1개 늘어나고, 양식은 다시 빈 상태로 그 자리에 남아 바로 다음 문항을 넣을 수 있다.
  - 저장 뒤에 양식을 숨기거나 다른 화면으로 옮기지 않는다.
  - 저장 뒤 페이지 전체를 새로 불러오지 않는다. 카드 목록만 다시 그린다.

## 2. 화면 배치 결정(PRD 4장의 「택1」)

| 택1 항목 | 결정 | 까닭 |
|---|---|---|
| 로그인 칸 | `/login` 화면(S2). 첫 화면에는 로그인 링크만 둔다. | 첫 화면은 대회 목록과 `build-sha`·`submitter`만으로 단순하게 둔다(2.6.1항, 2.6.9항). |
| 대회 개최 칸 | 별도 화면 `/contests/new`(S3). 첫 화면에 `contest-new` 링크(출제자에게만 보임)를 둔다. | 2.6.3항 `contest-new` 불릿 |
| 응시 목록 | 대회 화면(S4) 안. 그 대회의 출제자에게만 보인다. | 링크 단계를 줄여 채점 프로그램이 찾을 자리를 하나로 한다(2.6.1항). |
| 내 답안 | 대회 화면(S4) 안. 제출한 응시자에게만 보인다. `my-answers-link`는 두지 않는다. | 2.6.7항 `my-answers-link`는 「대회 화면에 없으면」 두는 것이다. |
| 순위표 | 대회 화면(S4) 안. 외부인에게도 보인다. `leaderboard-link`는 두지 않는다. | 외부인이 첫 화면 → 대회 화면만으로 순위표에 닿는다(2.6.1항, 2.6.8항). |
| 응시 화면 | `/contests/[id]/attempt`(S5). 그 응시의 문항 전체를 1개 화면에 보인다(결정 9). | 2.6.6항 |
| `logout` | 로그인한 상태의 모든 화면에 보이는 공통 헤더에 둔다. | 공고에 위치 규정이 없다(2.6.2항). 사용자 결정(2026-12-03): 「공통 헤더나 바닥글」. 바닥글에는 `build-sha`·`submitter`가 있어 헤더로 정했다. |
| `result` | 대회 화면(S4)과 응시 화면(S5) 둘 다에 둔다. 제출·지각·막힘·실패가 모두 이 표지로 나온다. | 공고에 위치 규정이 없다(2.6.6항). 사용자 결정(2026-12-03). 「지각」은 2.2절 5번, 「막힘」은 2.4절, 「실패」는 2.6.4항 `ai-draft` |
| 「막힘」 표시 | 별도 화면으로 옮기지 않고, 그 동작을 시도한 화면의 `result`에 보인다. | 2.4절 「앱은 규칙에서」 불릿. 사용자 결정(2026-12-03) |
| 응시 화면의 「화면을 벗어난 횟수」 | 글만 보여 주고 채점용 표지는 붙이지 않는다. | 2.2절 8번. 2.6절 「아래 이름을」 불릿(목록에 없는 요소). 사용자 결정(2026-12-03) |
| `build-sha`, `submitter` | 모든 화면 아래(공통 레이아웃의 바닥글) | 2.6.9항. `submitter` 값은 환경 변수 `NEXT_PUBLIC_SUBMITTER`로 받는다. 값은 「1917 권정원」(사용자 확인, 2026-12-03). |

## 3. DB 구조

2.7.3항 목록의 테이블과 열 이름은 그대로 둔다. 아래 「추가」 표시는 2.7.2항 「필요한 테이블과 열은 스스로 더해야 함」에 따라 더한 것이다. 이 추가분은 `README.md`에 명시해야 한다(2.7.2항, 4.2절 2번).

### 3.1 테이블과 열

#### `qz_profiles`

| 열 | 형 | 제약 | 비고 |
|---|---|---|---|
| `user_id` | uuid | PK, FK → `auth.users(id)` ON DELETE CASCADE | 2.7.3항 |
| `display_name` | text | NOT NULL, `CHECK (length(btrim(display_name)) between 1 and 40)` | 2.7.3항 |
| `role` | text | NOT NULL, `CHECK (role in ('setter','player'))` | 2.7.3항. 다른 테이블로 옮기지 않음(2.7.2항) |
| `created_at` | timestamptz | NOT NULL DEFAULT now() | 추가 |

#### `qz_contests`

| 열 | 형 | 제약 | 비고 |
|---|---|---|---|
| `id` | uuid | PK DEFAULT gen_random_uuid() | 2.7.3항 |
| `setter_id` | uuid | NOT NULL, FK → `qz_profiles(user_id)` | 2.7.3항 |
| `title` | text | NOT NULL, `CHECK (length(btrim(title)) > 0)` | 2.7.3항 |
| `starts_at` | timestamptz | NOT NULL | 2.7.3항 |
| `ends_at` | timestamptz | NOT NULL | 2.7.3항 |
| `created_at` | timestamptz | NOT NULL DEFAULT now() | 추가 |

- 테이블 제약: `CHECK (ends_at - starts_at between interval '6 minutes' and interval '24 hours')` (2.2절 3번)

#### `qz_contest_sources` (추가)

| 열 | 형 | 제약 | 비고 |
|---|---|---|---|
| `contest_id` | uuid | PK, FK → `qz_contests(id)` ON DELETE CASCADE | 대회마다 자료 1개 |
| `source_text` | text | NOT NULL | 대회의 자료(2.5절 4번, 2.6.4항 `source-text`) |
| `updated_at` | timestamptz | NOT NULL DEFAULT now() | |

#### `qz_questions`

| 열 | 형 | 제약 | 비고 |
|---|---|---|---|
| `id` | uuid | PK DEFAULT gen_random_uuid() | 2.7.3항 |
| `contest_id` | uuid | NOT NULL, FK → `qz_contests(id)` ON DELETE CASCADE | 2.7.3항 |
| `body` | text | NOT NULL, `CHECK (length(btrim(body)) > 0)` | 2.7.3항 |
| `choices` | text[] | NOT NULL, `CHECK (array_length(choices, 1) = 4)` | 2.7.3항 |
| `correct_choice` | smallint | NOT NULL, `CHECK (correct_choice between 1 and 4)` | 2.7.3항. 섞기 전 번호 |
| `approved` | boolean | NOT NULL DEFAULT false | 2.7.3항 |
| `criterion` | text | NULL | 추가. 판단 기준(2.5절 3번·4번) |
| `evidence` | text | NULL | 추가. 근거 문장 |
| `evidence_source` | text | NULL | 추가. 근거의 출처 |
| `origin` | text | NOT NULL DEFAULT 'manual', `CHECK (origin in ('manual','ai'))` | 추가. 손으로 넣음/AI 초안 구별 |
| `created_at` | timestamptz | NOT NULL DEFAULT now() | 추가 |

- 판단 기준, 근거, 출처가 비어 있어도 초안은 저장할 수 있다. 승인할 때 트리거가 검사한다(결정 8).

#### `qz_attempts`

| 열 | 형 | 제약 | 비고 |
|---|---|---|---|
| `id` | uuid | PK DEFAULT gen_random_uuid() | 2.7.3항 |
| `contest_id` | uuid | NOT NULL, FK → `qz_contests(id)` | 2.7.3항 |
| `player_id` | uuid | NOT NULL, FK → `qz_profiles(user_id)` | 2.7.3항 |
| `started_at` | timestamptz | NOT NULL DEFAULT now() | 2.7.3항. 함수가 `now()`로만 채움 |
| `submitted_at` | timestamptz | NULL, `CHECK (submitted_at is null or submitted_at >= started_at)` | 2.7.3항 |
| `score` | integer | NULL, `CHECK (score is null or score >= 0)` | 2.7.3항. 제출 때 함수가 계산 |
| `is_late` | boolean | NULL, `CHECK ((submitted_at is null) = (is_late is null))` | 추가. 지각 제출 기록(2.2절 5번) |
| `leave_count` | integer | NOT NULL DEFAULT 0, `CHECK (leave_count >= 0)` | 추가. 화면 이탈 횟수(2.2절 8번) |

- 테이블 제약: `UNIQUE (contest_id, player_id)` (결정 4, 2.2절 4번)

#### `qz_attempt_items` (추가)

| 열 | 형 | 제약 | 비고 |
|---|---|---|---|
| `attempt_id` | uuid | FK → `qz_attempts(id)` ON DELETE CASCADE | |
| `question_id` | uuid | FK → `qz_questions(id)` | |
| `position` | smallint | NOT NULL, `CHECK (position between 1 and 20)` | 보이는 문항 순서 |
| `choice_order` | smallint[] | NOT NULL, `CHECK (array_length(choice_order,1) = 4 and choice_order @> '{1,2,3,4}')` | 보이는 자리별 원래 선택지 번호 |

- PK `(attempt_id, question_id)`, `UNIQUE (attempt_id, position)` (결정 3)

#### `qz_responses`

| 열 | 형 | 제약 | 비고 |
|---|---|---|---|
| `attempt_id` | uuid | NOT NULL | 2.7.3항 |
| `question_id` | uuid | NOT NULL | 2.7.3항 |
| `choice` | smallint | NOT NULL, `CHECK (choice between 1 and 4)` | 2.7.3항. 섞기 전 번호 |

- PK `(attempt_id, question_id)`. 문항마다 답 1개다.
- 복합 FK `(attempt_id, question_id)` → `qz_attempt_items(attempt_id, question_id)` ON DELETE CASCADE. 그 응시에 나온 문항에만 답할 수 있다(결정 3).

### 3.2 인덱스

| 인덱스 | 대상 | 용도 |
|---|---|---|
| PK·UNIQUE가 만드는 인덱스 | 위 각 PK, `qz_attempts(contest_id, player_id)`, `qz_attempt_items(attempt_id, position)` | 유일성 보장, 응시 조회 |
| `qz_contests_starts_at_idx` | `qz_contests(starts_at)` | 첫 화면 대회 목록 정렬 |
| `qz_contests_setter_id_idx` | `qz_contests(setter_id)` | RLS 정책의 출제자 조회 |
| `qz_questions_contest_id_idx` | `qz_questions(contest_id)` | 대회별 문항, 승인 문항 수 계산 |
| `qz_attempts_player_id_idx` | `qz_attempts(player_id)` | RLS 정책의 본인 조회 |
| `qz_attempt_items_question_id_idx` | `qz_attempt_items(question_id)` | FK 참조 검사 |

### 3.3 권한과 RLS 정책

Supabase는 `public` 스키마의 새 테이블에 `anon`·`authenticated` 권한을 기본으로 준다. 그래서 마이그레이션 첫머리에서 아래를 실행하고, 필요한 것만 다시 준다.

```
revoke all on all tables in schema public from anon, authenticated;
```

| 테이블 | RLS | `anon` 권한 | `authenticated` 권한 | SELECT 정책 |
|---|---|---|---|---|
| `qz_profiles` | 켬 | 없음 | SELECT | `user_id = auth.uid()`(자기 행만) |
| `qz_contests` | 켬 | SELECT | SELECT | `true`(외부인도 대회 목록과 대회 화면, 2.1절) |
| `qz_contest_sources` | 켬 | 없음 | SELECT | 그 대회의 `setter_id = auth.uid()` |
| `qz_questions` | 켬 | 없음 | SELECT | 그 대회의 `setter_id = auth.uid()`(결정 2) |
| `qz_attempts` | 켬 | 없음 | SELECT | `player_id = auth.uid()` 또는 그 대회의 `setter_id = auth.uid()` |
| `qz_attempt_items` | 켬 | 없음 | SELECT | 그 응시의 `player_id = auth.uid()` |
| `qz_responses` | 켬 | 없음 | SELECT | 그 응시의 `player_id = auth.uid()` 또는 그 대회의 `setter_id = auth.uid()` |

- 모든 테이블에서 INSERT/UPDATE/DELETE 권한을 주지 않는다. 쓰기 정책도 두지 않는다.

### 3.4 RPC 함수

모든 함수는 `SECURITY DEFINER`, `set search_path = ''`로 만든다. `public`의 EXECUTE를 회수한 뒤 아래 표의 역할에만 준다.

| 함수 | 실행 역할 | 하는 일 | 근거 |
|---|---|---|---|
| `qz_create_profile(role, display_name)` | authenticated | 프로필이 없을 때만 생성 | 2.1절 |
| `qz_create_contest(title, starts_at, ends_at)` | authenticated | setter만. 시작 시각이 지금 이후인지 확인 | 2.2절 1번·3번 |
| `qz_update_contest(id, title, starts_at, ends_at)` | authenticated | 자기 대회, 시작 전만 | 2.2절 3번 |
| `qz_save_source(contest_id, source_text)` | authenticated | 자기 대회, 시작 전만. 문항이 없어도 저장(결정 11) | 2.5절 4번, 2.6.10항 |
| `qz_add_question(contest_id, body, choices, correct_choice, criterion, evidence, evidence_source, origin)` | authenticated | 초안으로 추가 | 2.2절 1번·2번 |
| `qz_update_question(...)` / `qz_delete_question(id)` | authenticated | 자기 대회, 시작 전. 수정하면 초안으로 되돌림 | 2.2절 1번·3번 |
| `qz_approve_question(id)` | authenticated | 2.5절 3번 검사 뒤 승인 | 2.5절 3번 |
| `qz_contest_view(contest_id)` | anon, authenticated | 대회 정보와 승인 문항 수 | 2.1절, 2.2절 3번 |
| `qz_start_attempt(contest_id)` | authenticated | 결정 4. 미제출 응시가 있으면 시각 검사 없이 돌려줌 | 2.2절 3번·4번·5번 |
| `qz_attempt_questions(attempt_id)` | authenticated | 자기 응시의 섞은 문항(정답 없음). 시각 검사 없음(결정 9) | 결정 2·3, 2.2절 5번 |
| `qz_save_response(attempt_id, question_id, choice)` | authenticated | 자기 응시, 미제출만 | 2.2절 4번 |
| `qz_submit_attempt(attempt_id, answers jsonb)` | authenticated | 답 저장, 제출 시각, 지각, 점수. 제한 시간이 지나도 거부하지 않음. 이미 제출한 응시는 막힘 | 결정 5·9, 2.2절 4번·5번 |
| `qz_record_leave(attempt_id)` | authenticated | 이탈 횟수 +1 | 결정 7 |
| `qz_my_answers(contest_id)` | authenticated | 내 답안과 점수, 공개 뒤에만 정답 | 2.3절 2번·3번 |
| `qz_attempt_list(contest_id)` | authenticated | 출제자에게 응시 목록과 이탈 횟수 | 2.2절 8번 |
| `qz_leaderboard(contest_id)` | anon, authenticated | 결정 6 | 2.3절 4번 |
| `qz_reveal_at(ends_at)` | (내부) | `ends_at + interval '5 minutes'` | 2.3절 1번 |

### 3.5 트리거

| 트리거 | 테이블·시점 | 막는 것 | 근거 |
|---|---|---|---|
| `qz_lock_after_start` | `qz_questions` BEFORE INSERT/UPDATE/DELETE, `qz_contests` BEFORE UPDATE, `qz_contest_sources` BEFORE INSERT/UPDATE/DELETE | 시작 뒤의 문항·정답·시각·승인 변경 | 2.2절 3번 |
| `qz_check_approval` | `qz_questions` BEFORE UPDATE | 승인 조건 미충족 승인. 내용이 바뀌면 `approved=false` | 2.5절 3번 |
| `qz_lock_submitted` | `qz_responses` BEFORE INSERT/UPDATE/DELETE | 제출 뒤 답안 변경 | 2.2절 4번, 2.3절 5번 |

### 3.6 ER 다이어그램

```mermaid
erDiagram
    auth_users ||--o| qz_profiles : "user_id"
    qz_profiles ||--o{ qz_contests : "setter_id (setter)"
    qz_profiles ||--o{ qz_attempts : "player_id (player)"
    qz_contests ||--o| qz_contest_sources : "contest_id"
    qz_contests ||--o{ qz_questions : "contest_id"
    qz_contests ||--o{ qz_attempts : "contest_id"
    qz_attempts ||--o{ qz_attempt_items : "attempt_id"
    qz_questions ||--o{ qz_attempt_items : "question_id"
    qz_attempt_items ||--o| qz_responses : "(attempt_id, question_id)"

    auth_users {
        uuid id PK
        text email
    }
    qz_profiles {
        uuid user_id PK, FK
        text display_name
        text role "setter | player"
        timestamptz created_at
    }
    qz_contests {
        uuid id PK
        uuid setter_id FK
        text title
        timestamptz starts_at
        timestamptz ends_at
        timestamptz created_at
    }
    qz_contest_sources {
        uuid contest_id PK, FK
        text source_text
        timestamptz updated_at
    }
    qz_questions {
        uuid id PK
        uuid contest_id FK
        text body
        text_array choices "4개"
        smallint correct_choice "1~4, 섞기 전"
        boolean approved
        text criterion
        text evidence
        text evidence_source
        text origin "manual | ai"
        timestamptz created_at
    }
    qz_attempts {
        uuid id PK
        uuid contest_id FK "UNIQUE(contest_id, player_id)"
        uuid player_id FK
        timestamptz started_at
        timestamptz submitted_at
        integer score
        boolean is_late
        integer leave_count
    }
    qz_attempt_items {
        uuid attempt_id PK, FK
        uuid question_id PK, FK
        smallint position "UNIQUE(attempt_id, position)"
        smallint_array choice_order "원래 번호"
    }
    qz_responses {
        uuid attempt_id PK, FK
        uuid question_id PK, FK
        smallint choice "1~4, 섞기 전"
    }
```

## 4. 남은 일과 확인할 것

- `submitter` 값은 「1917 권정원」으로 확인받았다(2.6.9항). 배포 때 Vercel 환경 변수 `NEXT_PUBLIC_SUBMITTER`에 넣는다.
- 위 결정마다 「막혔는지」는 publishable 키로 REST·RPC에 직접 보낸 요청과 그 응답으로 확인한다. 시험 항목은 `docs/TEST-PLAN.md`에 적는다.
- `db/schema.sql`은 마이그레이션을 적용한 뒤 Supabase MCP로 내보내 만든다(2.7.2항).
- 2.7.3항 목록에 더한 테이블과 열(`qz_contest_sources`, `qz_attempt_items`, `criterion`, `evidence`, `evidence_source`, `origin`, `is_late`, `leave_count`, `created_at`, `updated_at`)을 `README.md`에 적는다(2.7.2항, 4.2절 2번).

## 5. 공고 밖 판단

- 승인한 문항의 본문을 고치면 `approved`가 `false`로 돌아간다(다시 초안이 된다). 공고에 이 경우를 다룬 문장이 없다. 공고 2.2절 2번 「출제자가 승인한 문항만 대회에서 사용함」과 「모두 초안으로 시작하고 승인 과정을 거쳐야 함」에서 끌어낸 판단이다. 채점 프로그램은 승인한 뒤 문항을 고치지 않으므로 채점에는 영향이 없다.
