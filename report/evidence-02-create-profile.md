<!-- 작성일시: 2026-12-07 12:53 (KST) -->
# 증거 02: 역할 선택이 부르는 DB 함수 `qz_create_profile`이 DB에 없음

- 증상: 커밋 `7f1c03c`로 배포된 앱의 `/onboarding`에서 역할을 정하면 아래 오류가 난다.
  「막힘: Could not find the function public.qz_create_profile(p_display_name, p_role) in the schema cache」
- 원인: 앱 코드는 `qz_create_profile`을 부르도록 만들었고, 그 함수의 마이그레이션 파일(`supabase/migrations/20261207032414_qz_create_profile.sql`)도 같은 커밋에 넣었다. 그러나 그 마이그레이션을 DB에 적용하지 않은 채 함수를 부르는 앱 코드를 커밋했다. 그 커밋이 배포되어 역할을 저장할 수 없다.

## 가. 클로드가 틀렸다는 증거

- 틀리게 만든 커밋: `7f1c03c` (`feat(auth): 이메일·깃허브 로그인, 첫 로그인 역할 선택, logout`)
- 알린 곳: 커밋 `a121cc5`(`docs: 기말 과제 공고 추가`)의 공고 2.1절 「결정한」 불릿
  - 원문(`docs/기말 과제 공고 261126.md` 85줄): 「결정한 역할은 `qz_profiles`의 `role` 열에 저장해야 함(2.7.3항)」
- 틀린 파일과 줄(커밋 `7f1c03c`에서 `git grep -n "qz_create_profile" 7f1c03c -- src` 출력):
  ```
  7f1c03c:src/app/onboarding/actions.ts:16:  // 역할 값 검사와 「이미 정했으면 거부」는 DB 함수 qz_create_profile이 한다(로그인 사용자는 서버에서 확인).
  7f1c03c:src/app/onboarding/actions.ts:18:  const { error } = await supabase.rpc("qz_create_profile", {
  ```
- 그때 클로드가 한 보고: 커밋 `7f1c03c` 직후의 보고는 「`qz_create_profile`은 마이그레이션 파일만 만들고 DB에는 적용하지 않았다. 적용 전에는 역할을 골라도 저장되지 않는다」고 적었다. 그러나 함수가 없는 상태에서 그 함수를 부르는 앱 코드를 배포될 수 있는 커밋으로 남겼고, 로그인한 뒤의 동작은 확인하지 않았다.

## 나. 직접 확인한 증거

- 앱 화면 캡처: `증거02-qz_create_profile-없음-7f1c03c.png` (화면 아래 `build-sha` `7f1c03c`가 함께 보임). 사용자가 찍은 캡처이며, 이 파일을 작성한 시각에는 아직 저장소에 넣지 않았다.
- Supabase MCP `execute_sql`로 지금 DB의 `qz_` 함수 목록을 조회했다(2026-12-07 12:53 KST 무렵).

  보낸 쿼리:
  ```sql
  select p.proname as function_name,
         pg_get_function_identity_arguments(p.oid) as arguments,
         p.prosecdef as security_definer
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname like 'qz\_%'
  order by p.proname;
  ```

  받은 출력 원문:
  ```json
  [{"function_name":"qz_check_approval","arguments":"","security_definer":false},{"function_name":"qz_leaderboard","arguments":"p_contest_id uuid","security_definer":true},{"function_name":"qz_lock_after_start","arguments":"","security_definer":false},{"function_name":"qz_lock_submitted","arguments":"","security_definer":false},{"function_name":"qz_reveal_at","arguments":"p_ends_at timestamp with time zone","security_definer":false},{"function_name":"qz_setter_questions","arguments":"p_contest_id uuid","security_definer":true}]
  ```

  함수 6개 가운데 `qz_create_profile`이 없다.

- 보조: Supabase MCP `list_migrations` 출력 원문. 적용된 마이그레이션은 `qz_init` 1개뿐이고, `20261207032414_qz_create_profile`은 적용되지 않았다.
  ```json
  {"migrations":[{"version":"20261204183510","name":"qz_init"}]}
  ```

## 다. 고친 증거

- 고친 커밋: `3b53f5e` (`fix(db): qz_create_profile 함수를 DB에 적용하고 db/schema.sql 다시 내보냄`)
- 고친 방법: 마이그레이션 `20261207035438_qz_create_profile`을 Supabase MCP `apply_migration`으로 적용했다(응답 `{"success":true}`). 앱 코드는 바꾸지 않았다.
  - 고르지 않은 방법: `qz_profiles`에 `authenticated`의 INSERT 권한과 INSERT 정책을 주고 앱이 직접 넣는 방법. 앱 밖에서 REST로 직접 쓰는 길이 생기고, 모든 쓰기를 `SECURITY DEFINER` 함수로만 한다는 설계 결정 1과 어긋나서 고르지 않았다.
- 고친 뒤 Supabase MCP `list_migrations` 출력 원문:
  ```json
  {"migrations":[{"version":"20261204183510","name":"qz_init"},{"version":"20261207035438","name":"qz_create_profile"}]}
  ```
- 고친 뒤 함수 목록에 `qz_create_profile`이 있다(`execute_sql` 출력 원문에서 해당 행):
  ```json
  {"function_name":"qz_create_profile","arguments":"p_role text, p_display_name text","security_definer":true,"config":["search_path=\"\""],"anon_exec":false,"auth_exec":true,"public_exec":false}
  ```
- 동작 확인: 한 트랜잭션 안에서 역할을 바꿔 가며 실행하고, 끝에 오류를 내 전부 되돌렸다(실행 뒤 `qz_profiles` 5행, 프로필 없는 사용자 1명으로 실행 전과 같음). `execute_sql` 출력 원문:
  ```
  ERROR:  P0001: 시험 결과(전부 되돌림):
  T1 anon 호출: 42501 permission denied for function qz_create_profile
  T2 새 사용자 player로 정함: 성공
  T3 같은 사용자 setter로 다시: P0001 막힘: 역할은 이미 정했으므로 바꿀 수 없음
  T4 직접 UPDATE role: 42501 permission denied for table qz_profiles
  T5 직접 INSERT: 42501 permission denied for table qz_profiles
  T6 직접 DELETE: 42501 permission denied for table qz_profiles
     T2~T6 뒤 새 사용자의 role: player
  T7 응시자1 setter로: P0001 막힘: 역할은 이미 정했으므로 바꿀 수 없음
  T8 role=admin: P0001 막힘: 역할은 출제자(setter)나 응시자(player)여야 함
     T7~T8 뒤 응시자1의 role: player
  CONTEXT:  PL/pgSQL function inline_code_block line 58 at RAISE
  ```
- REST로 외부인(publishable 키)이 부른 요청과 응답(머리글 일부 줄임):
  ```
  $ curl -sS -i -X POST "https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/rpc/qz_create_profile" -H "apikey: (publishable 키)" -H "Content-Type: application/json; charset=utf-8" --data-binary @cp_body.json
  HTTP/1.1 401 Unauthorized
  Date: Mon, 07 Dec 2026 03:55:15 GMT
  Proxy-Status: PostgREST; error=42501
  [줄임: 그 밖의 머리글]

  {"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_create_profile"}
  ```
  고치기 전 오류는 「Could not find the function … in the schema cache」였다. 지금은 PostgREST가 함수를 찾고, 권한 단계에서 막는다.
- 아직 하지 않은 것: 배포 앱에서 실제로 로그인해 `/onboarding`으로 역할을 정하는 화면 확인과 그 캡처(`build-sha`가 함께 보이게). 비밀번호를 클로드에게 주지 않으므로 사용자가 한다.
