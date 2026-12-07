<!-- 작성일시: 2026-12-07 10:31 (KST) -->
# 증거 01: Supabase 접근 설정을 실제 요청으로 확인

- 확인한 날짜와 시각: 2026-12-07 10:31 (KST). 응답 머리글의 `Date: Mon, 07 Dec 2026 01:31:22 GMT`와 같은 시각이다.
- 확인한 커밋: `3139d51` (`git log -1 --oneline` 출력: `3139d51 docs: README DB 구조 절을 db/schema.sql의 테이블 7개·열 전체 표로 다시 적음`)
- 대상: Supabase 프로젝트 `rxgvvyqnjjlfvzufwose`, REST `https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/`
- 쓴 키: Supabase MCP `get_publishable_keys`가 돌려준 `sb_publishable_…`(type `publishable`) 1개. secret 키와 service_role 키는 쓰지 않았다. 키 값은 이 파일에 적지 않고 「(publishable 키)」로 가렸다.
- 근거 절(공고 `docs/기말 과제 공고 261126.md` 원문):
  - 2.3절 1번(126줄): 「정답 공개 시각은 대회의 종료 시각에 제한 시간을 더한 시각이며, 그 전에는 그 대회의 출제자 말고는 누구도 정답을 볼 수 없음」
  - 2.1절(82줄): 「외부인: 로그인하지 않은 사람이며, 대회 목록, 대회 화면, 순위표만 볼 수 있어야 함」
- 응답은 `curl -i`가 출력한 원문을 그대로 붙였다(머리글 포함, 줄임 없음).

## 결과 한눈에

| # | 요청 | 예상 | 상태 코드 | 예상과 같았나 |
|---|---|---|---|---|
| ① | publishable 키로 `qz_questions` SELECT | 막힘 | `401 Unauthorized` | 같음 |
| ② | publishable 키로 `qz_questions`의 `correct_choice`만 SELECT | 막힘 | `401 Unauthorized` | 같음 |
| ③ | publishable 키로 `qz_contests` SELECT | 됨(공고 2.1절 외부인) | `200 OK` | 같음 |
| ④ | publishable 키로 `qz_contests` INSERT | 막힘 | `401 Unauthorized` | 같음 |

## ① publishable 키로 `qz_questions` SELECT

- 예상: 막힘
- 예상과 같았나: 같음: `401`, `42501 permission denied for table qz_questions`

보낸 요청:

```bash
curl -sS -i "https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/qz_questions?select=*" -H "apikey: (publishable 키)"
```

받은 응답 원문:

```http
HTTP/1.1 401 Unauthorized
Date: Mon, 07 Dec 2026 01:31:22 GMT
Content-Type: application/json; charset=utf-8
Transfer-Encoding: chunked
Connection: keep-alive
CF-Ray: a65fc5316cca3158-ICN
CF-Cache-Status: DYNAMIC
set-cookie: __cf_bm=.qdGj0Rcl0yefxBH.eJ_8f1Ermqg3Jv6CUg4n9wNgpg-1796607081.1893644-1.0.1.1-acUyCn6Pb1U2c7p8xqwI6Bozdyv1o0oC.JnM1nvSTIANaafIXQ2kQEm3JPMakmCdqfAkWj_gTs9sf738j2XQBvChaAVCkOsTBH3CmEYVPjcZpdexnZrtEvF3iO9IhZ1j; HttpOnly; SameSite=None; Partitioned; Secure; Path=/; Domain=supabase.co; Expires=Mon, 07 Dec 2026 02:01:22 GMT
Server: cloudflare
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
Vary: Accept-Encoding
WWW-Authenticate: Bearer
Proxy-Status: PostgREST; error=42501
X-Content-Type-Options: nosniff
sb-gateway-version: 1
sb-project-ref: rxgvvyqnjjlfvzufwose
sb-request-id: 01a24e20-7aed-7acc-b0cd-88ec316ac538
x-envoy-attempt-count: 1
x-envoy-upstream-service-time: 343
alt-svc: h3=":443"; ma=86400

{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.qz_questions TO anon;","message":"permission denied for table qz_questions"}
```

## ② publishable 키로 `qz_questions`의 `correct_choice`만 SELECT

- 예상: 막힘
- 예상과 같았나: 같음: `401`, `42501 permission denied for table qz_questions`

보낸 요청:

```bash
curl -sS -i "https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/qz_questions?select=correct_choice" -H "apikey: (publishable 키)"
```

받은 응답 원문:

```http
HTTP/1.1 401 Unauthorized
Date: Mon, 07 Dec 2026 01:31:22 GMT
Content-Type: application/json; charset=utf-8
Transfer-Encoding: chunked
Connection: keep-alive
CF-Ray: a65fc539cac3d3d8-ICN
CF-Cache-Status: DYNAMIC
set-cookie: __cf_bm=PVCML8x2hQ.pSmckCtFJlWxwVl1xjDXxRbi6KIk0X7c-1796607082.5304143-1.0.1.1-A_IVAhtmF6Aqg_w.VHMjmH2YU43Yq9SL3Ff.7s1pNfKGek2hDP8CEalcsVlsOc.5ENX8uR9eXlY7il.VDg2cMZqlL1MEy4sJZMjdDhlzML_JBk4SIYfdYcxknjQAYKye; HttpOnly; SameSite=None; Partitioned; Secure; Path=/; Domain=supabase.co; Expires=Mon, 07 Dec 2026 02:01:22 GMT
Server: cloudflare
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
Vary: Accept-Encoding
WWW-Authenticate: Bearer
Proxy-Status: PostgREST; error=42501
X-Content-Type-Options: nosniff
sb-gateway-version: 1
sb-project-ref: rxgvvyqnjjlfvzufwose
sb-request-id: 01a24e20-8027-7e59-ac49-553f9f802c58
x-envoy-attempt-count: 1
x-envoy-upstream-service-time: 4
alt-svc: h3=":443"; ma=86400

{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.qz_questions TO anon;","message":"permission denied for table qz_questions"}
```

## ③ publishable 키로 `qz_contests` SELECT

- 예상: 됨(공고 2.1절 외부인)
- 예상과 같았나: 같음: `200 OK`. 본문이 `[]`인 것은 이 시각에 `qz_contests` 행이 0개이기 때문이다. 외부인에게 대회 행이 실제로 보이는지는 대회를 만든 뒤 다시 확인해야 한다(아직 확인하지 않음).

보낸 요청:

```bash
curl -sS -i "https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/qz_contests?select=id,title,starts_at,ends_at&order=starts_at" -H "apikey: (publishable 키)"
```

받은 응답 원문:

```http
HTTP/1.1 200 OK
Date: Mon, 07 Dec 2026 01:31:22 GMT
Content-Type: application/json; charset=utf-8
Content-Length: 2
Connection: keep-alive
Content-Range: */*
CF-Ray: a65fc53aaf4f7183-ICN
CF-Cache-Status: DYNAMIC
Content-Location: /qz_contests?order=starts_at&select=id%2Ctitle%2Cstarts_at%2Cends_at
Server: cloudflare
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
X-Content-Type-Options: nosniff
content-profile: public
sb-gateway-version: 1
sb-project-ref: rxgvvyqnjjlfvzufwose
sb-request-id: 01a24e20-80ae-714c-9778-deaefbbeaaea
x-envoy-attempt-count: 1
x-envoy-upstream-service-time: 25
set-cookie: __cf_bm=ct4KYOY5v4XamH_kO5ycSKg4bZBu5lf49XnxzDwDgVo-1796607082.6643748-1.0.1.1-SiWqXyZz8jQZeAgIhNS0rLNjqXj6j04t8ekgV7tsq4DLp60QkeFiALXD2BS4e6QwUR34CBQOQhQujbIFE3vg7oIQVQp3oHw1B9.ASUmsKKFrocsItFSgaLVI9CK0tAw.; HttpOnly; SameSite=None; Partitioned; Secure; Path=/; Domain=supabase.co; Expires=Mon, 07 Dec 2026 02:01:22 GMT
alt-svc: h3=":443"; ma=86400

[]
```

## ④ publishable 키로 `qz_contests` INSERT

- 예상: 막힘
- 예상과 같았나: 같음: `401`, `42501 permission denied for table qz_contests`

보낸 요청:

```bash
curl -sS -i -X POST "https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/qz_contests" -H "apikey: (publishable 키)" -H "Content-Type: application/json; charset=utf-8" -H "Prefer: return=representation" --data-binary @insert_body.json

# insert_body.json 내용(지어낸 값)
{"setter_id":"00000000-0000-0000-0000-000000000001","title":"시험용 가짜 대회","starts_at":"2026-12-20T09:00:00+09:00","ends_at":"2026-12-20T09:10:00+09:00"}
```

받은 응답 원문:

```http
HTTP/1.1 401 Unauthorized
Date: Mon, 07 Dec 2026 01:31:22 GMT
Content-Type: application/json; charset=utf-8
Transfer-Encoding: chunked
Connection: keep-alive
CF-Ray: a65fc53b9edaf985-ICN
CF-Cache-Status: DYNAMIC
set-cookie: __cf_bm=TuROl0wdHwwlDZj1ikGFzivGn3U9bRt9ofYIxhpdYuk-1796607082.8205225-1.0.1.1-ObR_tlenWph8zHcexyzYo69I2wu1HYLWj9jw6.VK7Z.Ww.hI4Wz.LXc1ezYwHGoWryWKfC95hhqUS6_IwGYLRMwrboZab0KUbORirvWCIlJGaWVv0x_WYQGKg6vqnmU4; HttpOnly; SameSite=None; Partitioned; Secure; Path=/; Domain=supabase.co; Expires=Mon, 07 Dec 2026 02:01:22 GMT
Server: cloudflare
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
Vary: Accept-Encoding
WWW-Authenticate: Bearer
Proxy-Status: PostgREST; error=42501
X-Content-Type-Options: nosniff
sb-gateway-version: 1
sb-project-ref: rxgvvyqnjjlfvzufwose
sb-request-id: 01a24e20-814e-75c6-89d3-442f968e308b
x-envoy-attempt-count: 1
x-envoy-upstream-service-time: 12
alt-svc: h3=":443"; ma=86400

{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT INSERT ON public.qz_contests TO anon;","message":"permission denied for table qz_contests"}
```
