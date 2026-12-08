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
| 2 | 응시자가 다른 응시자의 답안을 읽을 수 있는가 | 2.3절 3번 | **확인하지 않음**(로그인 세션 없음) |
| 3 | 출제자가 남의 대회 문항을 고치거나 승인할 수 있는가 | 2.2절 1번 | **확인하지 않음**(로그인 세션 없음) |
| 4 | 시작 시각이 지난 대회의 문항을 고칠 수 있는가 | 2.2절 3번 | **확인하지 않음**(로그인 세션 없음) |
| 5 | 응시자가 자기 점수나 역할을 바꿀 수 있는가 | 2.3절 5번 | **확인하지 않음**(로그인 세션 없음) |
| 6 | 제한 시간이 지난 응시를 제한 시간 안에 낸 것처럼 바꿀 수 있는가 | 2.2절 5번 | **확인하지 않음**(로그인 세션 없음) |

- 2~6번은 로그인한 계정의 세션이 있어야 보낼 수 있다. 비밀번호는 클로드에게 주지 않으므로, 사용자가 자기 터미널에서 로그인해 세션 토큰을 받은 뒤 보낸다. 그 결과는 받은 뒤 이 파일에 더한다.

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
