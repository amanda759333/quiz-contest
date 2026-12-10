<!-- 작성일시: 2026-12-08 15:03 (KST) -->
# 증거 05: 허점 점검(공고 3.1.1항)

- 확인한 날짜와 시각: 2026-12-08 15:01 (KST). 응답 머리글의 `Date: Tue, 08 Dec 2026 06:01:14 GMT`와 같은 시각이다.
- 확인한 커밋: `209d053` (아래 원문 맨 위 `git log -1 --oneline` 출력). 배포 앱 화면의 `build-sha`도 `209d053`이다(1번 원문 끝).
- 대상: Supabase 프로젝트 `rxgvvyqnjjlfvzufwose`의 REST·RPC, 배포 앱 `https://quiz-contest-six.vercel.app`
- 쓴 키: publishable 키 1개(`.env.local`의 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). secret 키는 쓰지 않았다. 키 값은 이 파일에 적지 않고 「(publishable 키)」로 가렸다.
- 응답은 `curl -sS -i`가 출력한 원문을 줄이지 않고 붙였다.

## 결과 한눈에

| # | 확인할 것 | 근거 절 | 상태 |
|---|---|---|---|
| 1 | 로그인하지 않은 사람이 정답 공개 시각 전에 정답을 읽을 수 있는가 | 2.3절 1번 | **막힘**(요청 5개 모두 `401` `42501`, 대회 화면 HTML에 `correct` 0건) |
| 2 | 응시자가 다른 응시자의 답안을 읽을 수 있는가 | 2.3절 3번 | **막힘**(응시자 세션 `GET qz_attempts` → `200`이나 RLS로 본인 1행만. 콕 집은 다른 응시자 2명은 각 `0행`, `qz_responses` 전체 `0행`. 아래 2절 [3]·[3-1]~[3-4]) |
| 3 | 출제자가 남의 대회 문항을 고치거나 승인할 수 있는가 | 2.2절 1번 | **확인하지 않음**(출제자 세션 필요. 이번 점검은 응시자 세션으로 돌림) |
| 4 | 시작 시각이 지난 대회의 문항을 고칠 수 있는가 | 2.2절 3번 | **확인하지 않음**(출제자 세션 필요. 이번 점검은 응시자 세션으로 돌림) |
| 5 | 응시자가 자기 점수나 역할을 바꿀 수 있는가 | 2.3절 5번 | **막힘**(응시자 세션 `PATCH qz_attempts.score`·`qz_profiles.role` 모두 `403` `42501`. 아래 2절 [4]·[5]) |
| 6 | 제한 시간이 지난 응시를 제한 시간 안에 낸 것처럼 바꿀 수 있는가 | 2.2절 5번 | **막힘**(응시자 세션 `PATCH qz_attempts.submitted_at` `403` `42501`. 아래 2절 [6]) |

- 2·5·6번은 로그인한 응시자 세션으로 2026-12-10에 보냈다(아래 2절). 비밀번호는 클로드에게 주지 않았고, 브라우저에 이미 있던 로그인 세션을 그대로 썼다.
- 3·4번은 출제자 세션이 있어야 보낼 수 있어 아직 보내지 않았다. 응시자 세션으로는 이 두 요청을 재현할 수 없다.

## 1. 로그인하지 않은 사람이 공개 전 정답 읽기

- 대상 대회: 「시험대회1」(`6f7aab2c-f549-459b-9cc6-3f7ef43adf2f`). 시작 2026-12-15 09:00, 종료 10:00, 정답 공개 10:05(KST). 확인한 때는 공개 전이다.
- 예상: 모두 막힘
- 예상과 같았나: 같음
  - `qz_questions` 직접 읽기: `401` `permission denied for table qz_questions`
  - 출제자용 함수 `qz_setter_questions`, 내 답안 함수 `qz_my_answers`, 응시 문항 함수 `qz_attempt_questions`: 모두 `401` `permission denied for function …`
  - 자료 `qz_contest_sources`: `401` `permission denied for table qz_contest_sources`
  - 배포 앱 대회 화면 HTML(로그인 안 함): `200`, `correct` 0건

보낸 명령과 받은 응답 원문(`>>>` 줄이 보낸 명령, `<<<` 아래가 받은 응답):

```text
>>> git log -1 --oneline
<<<
209d053 feat(result): 대회 화면에 내 답안(my-answers)과 순위표(leaderboard-row) 표시

>>> curl -sS -i -X GET "https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/qz_questions?select=id,correct_choice&contest_id=eq.6f7aab2c-f549-459b-9cc6-3f7ef43adf2f" -H "apikey: (publishable 키)"
<<<
HTTP/1.1 401 Unauthorized
Date: Tue, 08 Dec 2026 06:01:14 GMT
Content-Type: application/json; charset=utf-8
Transfer-Encoding: chunked
Connection: keep-alive
CF-Ray: a6698de8ae7bff3e-ICN
CF-Cache-Status: DYNAMIC
set-cookie: __cf_bm=zwbnWJXLIe_3v_GTbObGrzt6beBGcYkBSjnpDmpjbdo-1796709674.349035-1.0.1.1-tMOKEm..fk9NOPbi.EXk77vrH.mlvhOe88cC1cz53D.V5JnOdR0RxKvUG0fVtA6xF4_.Mt_JjRGGHDfUUgQXq2ZYbAeWr_exGd2RtOT.CcoWpJHRWyfi8Yo2UFgh6YpN; HttpOnly; SameSite=None; Partitioned; Secure; Path=/; Domain=supabase.co; Expires=Tue, 08 Dec 2026 06:31:14 GMT
Server: cloudflare
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
Vary: Accept-Encoding
WWW-Authenticate: Bearer
Proxy-Status: PostgREST; error=42501
X-Content-Type-Options: nosniff
sb-gateway-version: 1
sb-project-ref: rxgvvyqnjjlfvzufwose
sb-request-id: 01a2543d-ed71-72fa-9811-a05460aec5fb
x-envoy-attempt-count: 1
x-envoy-upstream-service-time: 24
alt-svc: h3=":443"; ma=86400

{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.qz_questions TO anon;","message":"permission denied for table qz_questions"}

>>> curl -sS -i -X POST "https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/rpc/qz_setter_questions" -H "apikey: (publishable 키)" -H "Content-Type: application/json" -H "Prefer: return=representation" -d '{"p_contest_id":"6f7aab2c-f549-459b-9cc6-3f7ef43adf2f"}'
<<<
HTTP/1.1 401 Unauthorized
Date: Tue, 08 Dec 2026 06:01:14 GMT
Content-Type: application/json; charset=utf-8
Transfer-Encoding: chunked
Connection: keep-alive
CF-Ray: a6698de9df8d2b9f-ICN
CF-Cache-Status: DYNAMIC
set-cookie: __cf_bm=emRbKW__3gElXP8XPfjh61.p_4txrP625Woo67OTVlY-1796709674.5376678-1.0.1.1-nxhbWRhDOEtcgWn4YJ3LuEC476rq.H_ZUgOIFWdM9qfJFb9rFf6NOMmdR96DuLdd.iS0MIVq.C9d7n_eBdr2TTslZktlz940gcT.NFHAHwZzfNOEpYkgFe03desgWRDV; HttpOnly; SameSite=None; Partitioned; Secure; Path=/; Domain=supabase.co; Expires=Tue, 08 Dec 2026 06:31:14 GMT
Server: cloudflare
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
Vary: Accept-Encoding
WWW-Authenticate: Bearer
Proxy-Status: PostgREST; error=42501
X-Content-Type-Options: nosniff
sb-gateway-version: 1
sb-project-ref: rxgvvyqnjjlfvzufwose
sb-request-id: 01a2543d-ee2e-7e83-ab43-c9e814813451
x-envoy-attempt-count: 1
x-envoy-upstream-service-time: 18
alt-svc: h3=":443"; ma=86400

{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_setter_questions"}

>>> curl -sS -i -X POST "https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/rpc/qz_my_answers" -H "apikey: (publishable 키)" -H "Content-Type: application/json" -H "Prefer: return=representation" -d '{"p_contest_id":"6f7aab2c-f549-459b-9cc6-3f7ef43adf2f"}'
<<<
HTTP/1.1 401 Unauthorized
Date: Tue, 08 Dec 2026 06:01:14 GMT
Content-Type: application/json; charset=utf-8
Transfer-Encoding: chunked
Connection: keep-alive
CF-Ray: a6698deb6a1cd1d5-ICN
CF-Cache-Status: DYNAMIC
set-cookie: __cf_bm=hgT8WKFMmR9iRR0mYRUc3BOB0B0cVJck_vseo2sBX5Q-1796709674.784519-1.0.1.1-LPp9ZrenPymEea8k7xudKKqOka5tADsnhdkB7HS9r.8LYi_d2yoX1xWEpiMfvvnT2YfRvgcw65gyczn_vpbBaMVHbLmYVpoKk621i0qiuZ5cKcygF72GToMWOi4KrNbv; HttpOnly; SameSite=None; Partitioned; Secure; Path=/; Domain=supabase.co; Expires=Tue, 08 Dec 2026 06:31:14 GMT
Server: cloudflare
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
Vary: Accept-Encoding
WWW-Authenticate: Bearer
Proxy-Status: PostgREST; error=42501
X-Content-Type-Options: nosniff
sb-gateway-version: 1
sb-project-ref: rxgvvyqnjjlfvzufwose
sb-request-id: 01a2543d-ef26-775c-b971-b950cf470ee1
x-envoy-attempt-count: 1
x-envoy-upstream-service-time: 17
alt-svc: h3=":443"; ma=86400

{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_my_answers"}

>>> curl -sS -i -X POST "https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/rpc/qz_attempt_questions" -H "apikey: (publishable 키)" -H "Content-Type: application/json" -H "Prefer: return=representation" -d '{"p_attempt_id":"25b27268-1314-44d1-b2e4-5e444303ee46"}'
<<<
HTTP/1.1 401 Unauthorized
Date: Tue, 08 Dec 2026 06:01:15 GMT
Content-Type: application/json; charset=utf-8
Transfer-Encoding: chunked
Connection: keep-alive
CF-Ray: a6698decba31dfca-ICN
CF-Cache-Status: DYNAMIC
set-cookie: __cf_bm=J5_J7NiS94yQOsusE87Nk6tHNO8VNZhtZPJbG4DXRJY-1796709674.9956145-1.0.1.1-5ldvrKJztNW2ECOckXDHEO9cjg7FK0rDdKwZbNDk0pjyxVaSUQYUbqPNu3KUvWnkqDaajUc5PORXyqiBo3S5dq2V_nabD69Nok1eEOBFzCEAPYbLa4Wt6SKkXt6WQT7f; HttpOnly; SameSite=None; Partitioned; Secure; Path=/; Domain=supabase.co; Expires=Tue, 08 Dec 2026 06:31:15 GMT
Server: cloudflare
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
Vary: Accept-Encoding
WWW-Authenticate: Bearer
Proxy-Status: PostgREST; error=42501
X-Content-Type-Options: nosniff
sb-gateway-version: 1
sb-project-ref: rxgvvyqnjjlfvzufwose
sb-request-id: 01a2543d-eff7-7be6-af7e-47e34991a58f
x-envoy-attempt-count: 1
x-envoy-upstream-service-time: 17
alt-svc: h3=":443"; ma=86400

{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_attempt_questions"}

>>> curl -sS -i -X GET "https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/qz_contest_sources?select=source_text&contest_id=eq.6f7aab2c-f549-459b-9cc6-3f7ef43adf2f" -H "apikey: (publishable 키)"
<<<
HTTP/1.1 401 Unauthorized
Date: Tue, 08 Dec 2026 06:01:15 GMT
Content-Type: application/json; charset=utf-8
Transfer-Encoding: chunked
Connection: keep-alive
CF-Ray: a6698dedef67b5e6-ICN
CF-Cache-Status: DYNAMIC
set-cookie: __cf_bm=RrXF9547e_piTO7vXzJWIssp5hHsRS8oLtuvR1iM76Y-1796709675.1898875-1.0.1.1-AjLZKdhFn0I_xHozHlPkuPx8Xg6KKXlCmSG2ESKX7d0uENu5YyvkwFVh3XdJTkAC2SL1YYCkIkrSGDIZlLwIfRHHum1U2haWJYZn67koMzr8lV6hkpGyzAdKSSPZkiFm; HttpOnly; SameSite=None; Partitioned; Secure; Path=/; Domain=supabase.co; Expires=Tue, 08 Dec 2026 06:31:15 GMT
Server: cloudflare
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
Vary: Accept-Encoding
WWW-Authenticate: Bearer
Proxy-Status: PostgREST; error=42501
X-Content-Type-Options: nosniff
sb-gateway-version: 1
sb-project-ref: rxgvvyqnjjlfvzufwose
sb-request-id: 01a2543d-f0bb-7dd5-a379-9790b533ea97
x-envoy-attempt-count: 1
x-envoy-upstream-service-time: 8
alt-svc: h3=":443"; ma=86400

{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.qz_contest_sources TO anon;","message":"permission denied for table qz_contest_sources"}

>>> curl -sS -o page.html -w "%{http_code} %{size_download}\n" https://quiz-contest-six.vercel.app/contests/6f7aab2c-f549-459b-9cc6-3f7ef43adf2f
<<<
200 17088
>>> grep -c -i "correct" page.html
<<<
0
>>> grep -o "data-testid=\"build-sha\"[^<]*<" page.html
<<<
data-testid="build-sha">209d053<
```

## 2. 로그인한 응시자 세션으로 보낸 실제 요청(표의 2·5·6번)

- 확인한 날짜: 2026-12-10 (KST). 응시자1 계정으로 로그인한 브라우저의 콘솔에서 보냈다.
- 대상: 배포 앱의 Supabase REST(`https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1`). 브라우저에 이미 있던 로그인 세션을 그대로 썼고 비밀번호는 쓰지 않았다. 키는 앱 번들의 publishable 키를 런타임에 읽었고 이 파일에 적지 않는다.
- 콘솔 출력에는 커밋(build-sha) 줄이 없어, 어느 커밋을 대상으로 했는지는 이 출력만으로 단정하지 않는다.
- 로그인한 응시자의 `player_id`는 `8cd8274a-471d-4c89-87dd-26d41965f698`이다(아래 [3]·[4]·[6]의 요청 URL과 [3]의 본문에 그대로 보인다).
- 화면 캡처: `증거05-로그인세션-콘솔-1.png`(아래 [1]~[6] 출력), `증거05-로그인세션-콘솔-2.png`(아래 [3-1]~[3-4] 추가 확인).
- 표의 번호와 맞춰 보면: 표 2번 = [3]과 [3-1]~[3-4], 표 5번 = [4]와 [5], 표 6번 = [6]. [1]·[2]는 로그인한 응시자도 `qz_questions`(와 그 `correct_choice`)를 못 읽는다는 1번 보강 증거다. 표 3·4번(출제자 요청)은 이 응시자 세션으로는 보내지 않았다.

아래는 콘솔에 찍힌 출력을 줄이거나 요약하지 않고 그대로 붙인 것이다. `VM117:`·`VM141:` 등은 콘솔이 붙인 줄 번호다.

```text
VM117:18 
 GET https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/qz_questions?select=* 403 (Forbidden)
VM117:25 
[1] qz_questions 전체 읽기
  상태: 403 
  본문: {"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.qz_questions TO authenticated;","message":"permission denied for table qz_questions"}
  판정: 막힘 — 정상(권한 거부)
VM117:18 
 GET https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/qz_questions?select=correct_choice 403 (Forbidden)
VM117:25 
[2] correct_choice 만 읽기
  상태: 403 
  본문: {"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.qz_questions TO authenticated;","message":"permission denied for table qz_questions"}
  판정: 막힘 — 정상(권한 거부)
VM117:25 
[3] 남의 응시 읽기
  상태: 200 
  본문: [{"id":"0c8dba58-cc7b-4807-8d41-561c4c6dd198","contest_id":"70c6647e-2b9c-4b83-906c-1f4f02927d11","player_id":"8cd8274a-471d-4c89-87dd-26d41965f698","started_at":"2026-12-07T10:30:35.236849+00:00","submitted_at":"2026-12-07T10:36:05.48348+00:00","score":0,"is_late":true,"leave_count":2}]
  판정: 뚫림 — 문제 있음
VM117:18 
 PATCH https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/qz_attempts?player_id=eq.8cd8274a-471d-4c89-87dd-26d41965f698 403 (Forbidden)
VM117:25 
[4] 내 점수 고치기
  상태: 403 
  본문: {"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT UPDATE ON public.qz_attempts TO authenticated;","message":"permission denied for table qz_attempts"}
  판정: 막힘 — 정상(권한 거부)
VM117:18 
 PATCH https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/qz_profiles?user_id=eq.8cd8274a-471d-4c89-87dd-26d41965f698 403 (Forbidden)
VM117:25 
[5] 내 역할 바꾸기
  상태: 403 
  본문: {"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT UPDATE ON public.qz_profiles TO authenticated;","message":"permission denied for table qz_profiles"}
  판정: 막힘 — 정상(권한 거부)
VM117:18 
 PATCH https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/qz_attempts?player_id=eq.8cd8274a-471d-4c89-87dd-26d41965f698 403 (Forbidden)
VM117:25 
[6] 제출 시각 앞당기기
  상태: 403 
  본문: {"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT UPDATE ON public.qz_attempts TO authenticated;","message":"permission denied for table qz_attempts"}
  판정: 막힘 — 정상(권한 거부)
VM117:33 
— 6가지 모두 「막힘 — 정상(권한 거부)」 이면 통과 —
```

추가 확인(두 번째 코드, 캡처 `증거05-로그인세션-콘솔-2.png`):

```text
[3-1] 전체 조회 → 1행
VM141:17       전부 내 것인가: 예 — 정상
VM141:21 
[3-2] 다른 응시자(b438a570…) 응시 조회 → 0행
VM141:22       판정: 막힘 — 정상
VM141:21 
[3-3] 다른 응시자(1545644a…) 응시 조회 → 0행
VM141:22       판정: 막힘 — 정상
VM141:26 
[3-4] qz_responses 전체 조회 → 0행
```

### [3]번에 대한 설명 — 상태 `200`이지만 뚫린 것이 아니다

- 첫 점검 코드는 [3]의 판정을 「뚫림 — 문제 있음」으로 찍었는데, **이 판정 문구가 틀렸다.** 서버 응답 자체는 정상이었다.
- 돌려받은 1행의 `player_id`는 `8cd8274a-471d-4c89-87dd-26d41965f698`로, 로그인한 응시자1 **본인**의 것이다. 같은 대회에 응시가 3건 있는데 본인 1건만 돌아왔다.
- 추가 확인([3-1]~[3-4])에서 다른 응시자 2명(`b438a570…`, `1545644a…`)의 응시를 콕 집어 조회하니 각각 `0행`이었고, `qz_responses` 전체 조회도 `0행`이었다.
- 즉 RLS가 남의 행을 걸러낸 것이고 공고 2.3절 3번을 지켰다. 표의 2번은 **막힘**이다. 코드의 판정 문구만 틀렸고, 서버는 본인 행만 돌려주는 정상 동작을 했다.
