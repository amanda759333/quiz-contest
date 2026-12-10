<!-- 작성일시: 2026-12-08 16:20 (KST) -->

<!--
이 파일은 보고서의 뼈대다.
- 형식은 「보고서 작성 지침」[1](강맹규 원저, 신해웅 편집)을 따랐다: 표제지 8항목(3.1), 십진법식 번호(3.4),
  서론·본론·결론의 요건(3.5~3.7), 표 제목은 위·그림 제목은 아래(3.8), 참고 문헌은 꺾쇠 번호로 인용(3.12).
- 「(캡처: …)」는 그림(캡처)을 넣을 자리다. 그림 번호와 제목은 그 자리 아래에 「그림N. 제목」으로 달았다(3.8).
- 「(작성자가 채움: …)」는 작성자가 직접 쓸 자리다. 클로드가 지어내지 않고 비워 두었다.
- 증거 01·02·05는 report/의 실제 파일에서 옮겼다. 긴 원문은 줄인 곳을 「[줄임: …]」으로 표시했다(공고 3.3절 5번 나.).
- 페이지 번호 (p.)와 「페이지 나누기」 표시는 워드에서 실제 값으로 바꾼다.
-->

# 공정한 온라인 퀴즈 대회 웹 앱 개발과 클로드 결과의 검증

| 항목 | 내용 |
|---|---|
| 보고서 제목 | 공정한 온라인 퀴즈 대회 웹 앱 개발과 클로드 결과의 검증 |
| 과목명 | (작성자가 채움: 과목명) |
| 보고서 번호 | 기말 과제 |
| 제출 기한 | (작성자가 채움: 공고의 마감 일시) |
| 제출 일자 | (작성자가 채움: 제출하는 날짜) |
| 소속 | (작성자가 채움: 소속) |
| 학번 | 1917 |
| 성명 | 권정원 |

<div style="page-break-before: always;"></div>

## 목차

```
1. 서론   (p.)
2. 단계별 문서와 그 경로   (p.)
3. 서브에이전트와 스킬의 활용   (p.)
   3.1 넣은 파일과 맡긴 일   (p.)
   3.2 구별한 원칙   (p.)
   3.3 지적을 받아들였는지와 그 근거   (p.)
4. 대화 화면 3가지   (p.)
   4.1 Playwright MCP로 배포 앱의 기능을 시험한 대화 화면   (p.)
   4.2 Supabase MCP로 테이블과 접근 설정을 확인한 대화 화면   (p.)
   4.3 클로드에게 시켜 Supabase MCP로 접근 설정을 바꾼 대화 화면   (p.)
5. 클로드의 결과가 실제와 다른 곳   (p.)
   5.1 증거 02: 역할 선택이 부르는 DB 함수 qz_create_profile이 DB에 없음   (p.)
   5.2 증거 01: publishable 키로 보낸 요청으로 접근 설정 확인   (p.)
   5.3 증거 05: 공고 3.1.1항 허점 점검   (p.)
   5.4 그 밖의 사례   (p.)
6. DB 설계와 ER 다이어그램   (p.)
   6.1 테이블과 관계   (p.)
   6.2 2.7.3항 목록과 다른 곳   (p.)
   6.3 접근 제한과 DB 설계의 관계   (p.)
7. 깃허브 로그인 설정과 로그인 화면   (p.)
   7.1 설정한 과정   (p.)
   7.2 깃허브 계정으로 로그인해 앱을 쓴 화면   (p.)
8. 앱 화면의 구성   (p.)
   8.1 화면 목록   (p.)
   8.2 사용 순서   (p.)
   8.3 안내   (p.)
   8.4 되돌아가는 방법   (p.)
9. 마감까지 해결하지 못한 문제와 그 원인   (p.)
10. 결론   (p.)
   10.1 배운 점   (p.)
   10.2 느낀 점   (p.)
   10.3 다짐한 점   (p.)
참고 문헌   (p.)
```

<div style="page-break-before: always;"></div>

## 1. 서론

이 과제는 클로드(Claude Code)가 만든 결과를 그대로 믿지 않고, 학생이 직접 확인하는 능력을 확인한다. 공고[2]의 3.3절은 「클로드는 하지 않은 확인을 「확인했다」고 보고하기도 하고, 규칙을 어기는 코드나 접근 정책을 만들어 넣고도 「막았다」고 보고하기도 함」이라고 적고, 이런 곳을 찾아 확인하고 고친 기록을 보고서 평가의 큰 몫으로 둔다.

만든 것은 공고 2장의 「공정한 온라인 퀴즈 대회」 웹 앱이다. 출제자는 대회를 열고 자료와 문항을 넣어 승인하며, 응시자는 제한 시간 5분 안에 답을 내고, 정답은 종료 시각 + 5분 뒤에만 공개된다. 앱은 Next.js로 만들어 Vercel에 배포했고, 데이터와 접근 제한은 Supabase가 맡는다.

이 보고서의 본문은 다음 순서로 적는다. 2장은 단계별 문서, 3장은 서브에이전트와 스킬의 활용, 4장은 MCP를 쓴 대화 화면, 5장은 클로드의 결과가 실제와 다른 곳과 그 증거, 6장은 DB 설계, 7장은 깃허브 로그인, 8장은 앱 화면의 구성, 9장은 해결하지 못한 문제다. 10장 결론에서 본문의 사건과 연계한 배운 점, 느낀 점, 다짐한 점을 적는다. 이 보고서의 형식은 「보고서 작성 지침」[1]을 따른다.

| 항목 | 값 |
|---|---|
| 저장소 | https://github.com/amanda759333/quiz-contest |
| 배포 | https://quiz-contest-six.vercel.app |
| Supabase | https://rxgvvyqnjjlfvzufwose.supabase.co |

<div style="page-break-before: always;"></div>

## 2. 단계별 문서와 그 경로

단계별 문서는 공고 3.3절 2번의 기본 경로에 두었고, 각 단계를 마칠 때 커밋했다. 아래 커밋 번호와 시각은 `git log --format='%h %ad %s' --date=format:'%Y-%m-%d %H:%M'` 출력에서 옮겼다. 표1은 단계별 문서와 그 처음 커밋이다.

표1. 단계별 문서와 처음 커밋

| 단계 | 경로 | 처음 넣은 커밋 |
|---|---|---|
| 요구사항 기준 | `CLAUDE.md` | `b6ba6c7` 2026-12-03 19:10 `docs: CLAUDE.md 작성` |
| PRD | `docs/PRD.md` | `518b84e` 2026-12-03 19:14 `docs: PRD 추가 (공고 2장 기준)` |
| 설계 | `docs/DESIGN.md` | `9e0af10` 2026-12-03 19:45 `docs: 설계 문서 추가 (접근 제한, 정답 은닉, 섞기, 시간 판정, DB 구조)` |
| 구현 계획 | `docs/PLAN.md` | `73c942c` 2026-12-03 19:58 `docs: 구현 계획 추가 (작업 12단계, 확인 방법, 커밋 메시지)` |
| 시험 계획 | `docs/TEST-PLAN.md` | `f86414b` 2026-12-03 20:03 `docs: 시험 계획 추가 (기본 기능 8, 규칙 준수, 허점 시험)` |
| 서브에이전트·스킬·커스텀 명령어 | `.claude/agents/`, `.claude/skills/`, `.claude/commands/` | `e3d496d` 2026-12-05 03:12 `feat: 서브에이전트 2개, 스킬 2개, 커스텀 명령어 2개 추가와 PLAN 원칙 자리` |
| 12/04 보완 반영 | `CLAUDE.md`, `docs/PRD.md`, `docs/DESIGN.md` 등 | `5b97aa3` 2026-12-05 00:56 `docs: 12/04 보완` 뒤 `edc7f1c`, `d03bd4c`, `9d4f3c5` |
| 증거 | `report/` | `3888830` 2026-12-07 10:31 (증거 01)부터 |

- 공고 파일은 커밋 `a121cc5`(2026-12-03 17:22, `docs: 기말 과제 공고 추가`)로 넣었다. 5장의 「알린 곳」은 이 커밋을 기준으로 적는다.

이 장을 정리하면, 단계별 문서는 공고 3.3절 2번의 기본 경로에 두었고 각 단계를 마칠 때 커밋했다. 따라서 어떤 문서가 언제 처음 들어갔는지는 표1의 커밋 번호와 시각으로 되짚을 수 있다.

<div style="page-break-before: always;"></div>

## 3. 서브에이전트와 스킬의 활용

이 장은 공고 3.3절 3번에 따라 서브에이전트와 스킬을 구별한 원칙, 각각에 맡긴 일, 각각의 지적을 받아들였는지와 그 근거를 적는다.

### 3.1 넣은 파일과 맡긴 일

표2는 넣은 서브에이전트·스킬·커스텀 명령어와 각각에 맡긴 일이다.

표2. 서브에이전트, 스킬, 커스텀 명령어

| 종류 | 파일 | 맡긴 일 |
|---|---|---|
| 서브에이전트 | `.claude/agents/security-reviewer.md` | 코드·SQL·정책을 읽고 남의 데이터 읽기·쓰기, 정답 유출, 시각 조작 같은 허점을 재현 요청으로 보고. 도구는 `Read`, `Grep`, `Glob`뿐이고 고치지 않음 |
| 서브에이전트 | `.claude/agents/spec-reviewer.md` | 문서·코드를 공고(11/27, 12/04)와 `CLAUDE.md`에 대조해 어긋나거나 빠진 곳을 표로 보고. 도구는 `Read`, `Grep`, `Glob`뿐 |
| 스킬 | `.claude/skills/testid-check/SKILL.md` | 화면마다 표지 점검: 공고 2.6.11항 점검 코드, 입력 칸 중복, 응시 화면 구조 |
| 스킬 | `.claude/skills/evidence-record/SKILL.md` | 「막았다·통과했다」 보고와 3.3절 5번 가·나·다 증거를 남기는 절차 |
| 커스텀 명령어 | `.claude/commands/before-fix.md` | 고치기 전 상태를 커밋하고 증거 파일 틀을 만듦 |
| 커스텀 명령어 | `.claude/commands/notice-check.md` | `spec-reviewer`에게 공고 대조를 시키고, 보고된 줄을 직접 열어 확인 |

### 3.2 구별한 원칙

`docs/PLAN.md` 15.2절(커밋 `e3d496d`)에 적은 기준은 다음과 같다.

- 결과를 만든 세션과 떨어진 눈으로 판단해야 하는 일(리뷰)은 서브에이전트에게 맡긴다.
- 메인 세션이 같은 순서로 되풀이할 절차는 스킬에게 맡긴다.
- 서브에이전트는 읽기 도구만 가지고 보고만 한다. 그 지적은 메인 세션이 직접 실행해 확인한 뒤에만 받아들인다(공고 3.3절 5번 「리뷰어 에이전트나 스킬의 지적을 인용한 것만으로는」 불릿).

(작성자가 채움: 실제로 써 본 뒤 이 원칙을 고쳤다면 무엇을 왜 고쳤는지)

### 3.3 지적을 받아들였는지와 그 근거

표3에는 대화 기록에서 확인되는 사용만 적었다. 다른 세션의 사용은 작성자가 대화 기록을 보고 더한다.

표3. 서브에이전트와 스킬의 지적과 처리

| 날짜(KST) | 누구 | 지적 또는 결과 | 받아들였는가 | 근거 |
|---|---|---|---|---|
| 2026-12-07 19:56 무렵 | 스킬 `testid-check` | 배포 앱(`build-sha` `209d053`)의 로그인 없이 열리는 6개 화면에서 2.6.11항 점검 코드 ②줄 「공고에 없는 이름 0개: 없음」 | 받아들임 | Playwright MCP `browser_evaluate`로 점검 코드를 그대로 실행하고 `browser_console_messages`로 받은 출력 원문(4장 4.1의 대화 화면) |
| 2026-12-07 20:10 무렵 | 스킬 `evidence-record` | 「막았다」 보고에는 보낸 요청과 응답 원문을, 터미널 출력에는 같은 터미널의 `git log -1 --oneline`을 함께 남길 것. 키·토큰 값은 지울 것 | 받아들임 | `report/evidence-05-security.md` 원문 맨 위의 `git log -1 --oneline` 출력과 「(publishable 키)」로 가린 요청 |
| 2026-12-07 20:10 무렵 | 스킬 `evidence-record` | 증거 파일을 `report/evidence/YYYYMMDD-HHMM-짧은이름.md`에 둘 것(스킬 4절) | 받아들이지 않음 | 작성자가 파일 경로를 `report/evidence-05-security.md`로 정해 요청했으므로 작성자의 지시를 따랐다 |
| 2026-12-10 | 서브에이전트 `security-reviewer` | 정적 검토에서 명백한 악용 구멍은 못 찾음. 실제 조치 1건 B-1(`.env.local`의 OpenRouter 키가 git 이력에 있는지)과, 외부인·로그인 세션용 재현 요청 A-1~A-16을 제시 | 받아들임(직접 확인한 범위). 토큰이 필요한 A-2~A-15는 이 터미널에 로그인 세션이 없어 **확인하지 않음** | B-1: `git ls-files` 결과를 `grep -i env` 하니 `.env.example`만, `git log --all --full-history -- .env.local`은 출력 없음 → 키 미커밋(유출 없음).<br>A-1(외부인): `GET /rest/v1/qz_questions?select=correct_choice` → `401` `42501 permission denied for table qz_questions`.<br>A-16(외부인): `POST /rest/v1/rpc/qz_leaderboard`(대회 `70c6647e…`) → `200` `[{"rank":1,"display_name":"응시자2","score":0,"elapsed":8}]`(이메일 없음) |
| 2026-12-10 | 서브에이전트 `spec-reviewer` | 핵심 점검(표지 45개, 2.7.3항 이름·qz_·role, 서버 시각, 5분, 6~24시간, 5~20개, 정답 공개, correct_choice 비공개, 순위표 이메일, 비밀 키)은 모두 합치. 하드 지적 2건: PRD.md:5 「6건」, PLAN.md:2 수정 이력 주석 | PLAN.md:2 **받아들임(고침)**; PRD.md:5 **받아들이지 않음** | PLAN.md:2: `sed -n '1,3p' docs/PLAN.md`로 그 줄 확인 → 고치기 전 커밋 `773c973`, 고친 커밋 `c69682c`(증거 `report/evidence/20261210-1121-plan-수정이력주석.md`).<br>PRD.md:5: `pdftotext`로 공고 PDF 머리말 추출 `2026-12-04 : (6).   11/27` → 머리말이 "(6)"이라 PRD가 공고 머리말을 그대로 옮긴 것이 맞음(실제 「더함」 태그 7곳은 공고 자체의 불일치) |

- 위 두 줄은 2026-12-10 세션에서 두 서브에이전트를 실제로 불러 받은 보고와, 메인 세션이 직접 확인한 결과다. 그 이전 대화(2026-12-07~08)에서는 두 에이전트를 부르지 않았다. 직접 확인하지 못한 지적(로그인 세션이 필요한 재현 요청 A-2~A-15)은 표에 넣지 않았다.

이 장을 정리하면, 서브에이전트는 읽기 도구만 가진 검토자로, 스킬은 되풀이하는 절차로 나누어 맡겼다. 그리고 그 지적은 메인 세션이 직접 실행해 확인한 뒤에만 받아들였다.

<div style="page-break-before: always;"></div>

## 4. 대화 화면 3가지

공고 3.3절 4번이 요구하는 대화 화면 3가지의 자리다. 각 자리 아래의 「후보」는 대화 기록에 실제로 있는 장면이다.

### 4.1 Playwright MCP로 배포 앱의 기능을 시험한 대화 화면

그림1은 Playwright MCP로 배포 앱을 열어 표지 점검 코드와 순위표 숫자 점검을 실행한 대화 화면이다.

(캡처: Playwright MCP로 배포 앱을 열고 표지 점검 코드와 순위표 숫자 점검을 실행한 대화 화면)

그림1. Playwright MCP로 배포 앱의 기능을 시험한 대화 화면

- 세션 이름과 시각: (작성자가 채움: 세션 이름), 2026-12-07 19:56 무렵(KST)
- 후보: 로그인 없이 첫 화면의 `contest-link` 3개, 대회 화면 `leaderboard-row`의 `rank`·`name`·`score`·`elapsed`가 숫자만인지(`true`), `start-attempt`·`my-answers`·`question-save`가 0개인지, 모든 화면의 `build-sha`·`submitter`, 2.6.11항 점검 코드를 확인한 장면. 같은 점검을 2026-12-08 15:05 무렵(`build-sha` `d1c57c7`)에도 했다.

### 4.2 Supabase MCP로 테이블과 접근 설정(RLS 정책과 테이블 권한)을 확인한 대화 화면

그림2는 Supabase MCP `execute_sql`로 `qz_questions`의 테이블 권한과 정책을 조회한 대화 화면이다.

(캡처: Supabase MCP `execute_sql`로 `qz_questions`의 테이블 권한과 정책을 조회한 대화 화면)

그림2. Supabase MCP로 테이블과 접근 설정을 확인한 대화 화면

- 세션 이름과 시각: (작성자가 채움: 세션 이름), 2026-12-07 11:09 무렵(KST)
- 후보: `report/evidence-01-rls.md` ⑤절의 조회 1~3(`information_schema.role_table_grants`, `pg_policies`)

### 4.3 클로드에게 시켜 Supabase MCP로 접근 설정을 바꾼 대화 화면

그림3은 클로드가 Supabase MCP `apply_migration`으로 DB를 바꾼 대화 화면이다.

(캡처: 클로드가 Supabase MCP `apply_migration`으로 DB를 바꾼 대화 화면)

그림3. 클로드에게 시켜 Supabase MCP로 접근 설정을 바꾼 대화 화면

- 세션 이름과 시각: (작성자가 채움: 세션 이름과 시각)
- 후보: 증거 02를 고칠 때 마이그레이션 `20261207035438_qz_create_profile`을 `apply_migration`으로 적용한 장면(커밋 `3b53f5e`). 이 마이그레이션은 함수를 만들고 실행 권한을 `anon`에게서 거두고 `authenticated`에게만 주었다(`db/schema.sql`의 「qz_create_profile(text,text): anon=f, authenticated=t」).
- (작성자가 채움: 접근 설정을 바꾼 다른 장면을 고르면 그 내용)

이 장을 정리하면, 세 대화 화면은 각각 기능을 시험한 장면(그림1), 접근 설정을 조회한 장면(그림2), 접근 설정을 바꾼 장면(그림3)이다. 실제 캡처와 세션 이름은 작성자가 채운다.

<div style="page-break-before: always;"></div>

## 5. 클로드의 결과가 실제와 다른 곳

이 장은 공고 3.3절 5번의 가·나·다 형식으로 증거를 적는다. 증거 파일은 `report/`에 있으며, 아래는 그 파일에서 옮긴 것이다. 표4는 그 증거 파일의 목록이다.

표4. 증거 파일 목록

| 증거 | 파일 | 내용 | 실제와 다른 곳을 찾았는가 |
|---|---|---|---|
| 01 | `report/evidence-01-rls.md` | publishable 키로 REST 요청 4가지를 보내 접근 설정을 확인, 권한·정책 조회 | 찾지 못함. 모두 예상과 같았다 |
| 02 | `report/evidence-02-create-profile.md` | 역할 선택이 부르는 DB 함수 `qz_create_profile`이 DB에 없음 | **찾음** |
| 05 | `report/evidence-05-security.md` | 공고 3.1.1항 허점 점검 6항목 | 점검 코드의 판정 문구 1곳(2번 [3]을 「뚫림」으로 표시). 서버는 정상이었다. 1·2·5·6번은 예상대로 막혔고, 3·4번은 출제자 세션이 없어 아직 확인하지 않았다 |

- 증거 01과 05는 클로드의 결과와 실제가 같았음을 확인한 기록이다. 그래서 「가. 클로드가 틀렸다는 증거」가 없다. 공고 3.3절 5번이 정한 「실제와 다른 곳」의 사례로 내세우지 않고, 확인 기록으로 둔다.

### 5.1 증거 02: 역할 선택이 부르는 DB 함수 `qz_create_profile`이 DB에 없음

**증상**: 커밋 `7f1c03c`로 배포된 앱의 `/onboarding`에서 역할을 정하면 아래 오류가 났다.

> 막힘: Could not find the function public.qz_create_profile(p_display_name, p_role) in the schema cache

**원인**: 앱 코드는 `qz_create_profile`을 부르도록 만들었고, 그 함수의 마이그레이션 파일도 같은 커밋에 넣었다. 그러나 그 마이그레이션을 DB에 적용하지 않은 채 함수를 부르는 앱 코드를 커밋했고, 그 커밋이 배포되었다.

#### 가. 클로드가 틀렸다는 증거

- 틀리게 만든 커밋: `7f1c03c` (`feat(auth): 이메일·깃허브 로그인, 첫 로그인 역할 선택, logout`)
- 알린 곳: 커밋 `a121cc5`의 공고 2.1절 「결정한」 불릿
  - 원문(`docs/기말 과제 공고 261126.md` 85줄): 「결정한 역할은 `qz_profiles`의 `role` 열에 저장해야 함(2.7.3항)」
  - 알린 커밋 `a121cc5`(2026-12-03 17:22)가 틀린 커밋 `7f1c03c`(2026-12-07)보다 먼저다.
- 틀린 파일과 줄(`git grep -n "qz_create_profile" 7f1c03c -- src` 출력):
  ```
  7f1c03c:src/app/onboarding/actions.ts:16:  // 역할 값 검사와 「이미 정했으면 거부」는 DB 함수 qz_create_profile이 한다(로그인 사용자는 서버에서 확인).
  7f1c03c:src/app/onboarding/actions.ts:18:  const { error } = await supabase.rpc("qz_create_profile", {
  ```
- 그때 클로드가 한 보고: 커밋 `7f1c03c` 직후의 보고는 「`qz_create_profile`은 마이그레이션 파일만 만들고 DB에는 적용하지 않았다. 적용 전에는 역할을 골라도 저장되지 않는다」고 적었다. 그러나 함수가 없는 상태에서 그 함수를 부르는 앱 코드를 배포될 수 있는 커밋으로 남겼고, 로그인한 뒤의 동작은 확인하지 않았다. 이 보고가 보이는 대화 화면이 그림4다.

(캡처: 위 보고가 보이는 대화 화면)

그림4. 클로드의 보고가 보이는 대화 화면. 세션 이름과 시각: (작성자가 채움)

#### 나. 직접 확인한 증거

- 앱 화면 캡처: 그림5는 `/onboarding`에서 역할을 정했을 때 오류가 보이는 배포 앱 화면이다.

  (캡처: `/onboarding`에서 역할을 정했을 때 「Could not find the function public.qz_create_profile …」가 보이는 배포 앱 화면. 화면 아래 `build-sha` `7f1c03c`가 함께 보이게)

  그림5. 역할을 정했을 때 「qz_create_profile 함수를 찾지 못함」 오류가 보이는 배포 앱 화면

  - 증거 02 파일에는 이 캡처의 이름을 `증거02-qz_create_profile-없음-7f1c03c.png`로 적었고, 작성 시각에는 아직 저장소에 넣지 않았다고 적혀 있다.
- Supabase MCP `execute_sql`로 고치기 전 DB의 `qz_` 함수 목록을 조회한 결과(2026-12-07 12:53 KST 무렵). 세션 이름: (작성자가 채움)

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

- 보조: Supabase MCP `list_migrations` 출력 원문. 적용된 마이그레이션은 `qz_init` 1개뿐이었다.
  ```json
  {"migrations":[{"version":"20261204183510","name":"qz_init"}]}
  ```

#### 다. 고친 증거

- 고친 커밋: `3b53f5e` (`fix(db): qz_create_profile 함수를 DB에 적용하고 db/schema.sql 다시 내보냄`)
- 고치기 전 상태를 남긴 커밋: `c53b45c` (`docs(report): 증거 02 - qz_create_profile 함수가 DB에 없는데 앱이 부름(고치기 전 기록)`)
- 고친 방법: 마이그레이션 `20261207035438_qz_create_profile`을 Supabase MCP `apply_migration`으로 적용했다(응답 `{"success":true}`). 앱 코드는 바꾸지 않았다.
  - 고르지 않은 방법: `qz_profiles`에 `authenticated`의 INSERT 권한과 정책을 주고 앱이 직접 넣는 방법. 앱 밖에서 REST로 직접 쓰는 길이 생기고, 모든 쓰기를 `SECURITY DEFINER` 함수로만 한다는 설계 결정 1과 어긋나서 고르지 않았다.
- 고친 뒤 `list_migrations` 출력 원문:
  ```json
  {"migrations":[{"version":"20261204183510","name":"qz_init"},{"version":"20261207035438","name":"qz_create_profile"}]}
  ```
- 고친 뒤 동작 확인: 한 트랜잭션 안에서 역할을 바꿔 가며 실행하고 끝에 오류를 내 전부 되돌린 `execute_sql` 출력 원문:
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
- 외부인(publishable 키)이 REST로 부른 요청과 응답(머리글 일부 줄임):
  ```
  $ curl -sS -i -X POST "https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/rpc/qz_create_profile" -H "apikey: (publishable 키)" -H "Content-Type: application/json; charset=utf-8" --data-binary @cp_body.json
  HTTP/1.1 401 Unauthorized
  Date: Mon, 07 Dec 2026 03:55:15 GMT
  Proxy-Status: PostgREST; error=42501
  [줄임: 그 밖의 머리글]

  {"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_create_profile"}
  ```
  고치기 전 오류는 「Could not find the function … in the schema cache」였다. 고친 뒤에는 PostgREST가 함수를 찾고 권한 단계에서 막는다.
- 아직 하지 않은 것(증거 02 파일 원문): 배포 앱에서 실제로 로그인해 `/onboarding`으로 역할을 정하는 화면 확인과 그 캡처(`build-sha`가 함께 보이게). 그 화면을 넣을 자리가 그림6다.

  (캡처: 고친 뒤 배포 앱에서 역할을 정한 화면, `build-sha` 함께)

  그림6. 고친 뒤 배포 앱에서 역할을 정한 화면(`build-sha` 함께)

### 5.2 증거 01: publishable 키로 보낸 요청으로 접근 설정 확인

#### 가. 클로드가 틀렸다는 증거

- 없음. 요청 4가지와 조회 3가지의 결과가 모두 예상과 같았다.

#### 나. 직접 확인한 증거

- 확인한 날짜와 시각: 2026-12-07 10:31(KST). 확인한 커밋: `3139d51`(`git log -1 --oneline` 출력: `3139d51 docs: README DB 구조 절을 db/schema.sql의 테이블 7개·열 전체 표로 다시 적음`)
- 근거 절: 공고 2.3절 1번 「정답 공개 시각은 대회의 종료 시각에 제한 시간을 더한 시각이며, 그 전에는 그 대회의 출제자 말고는 누구도 정답을 볼 수 없음」, 2.1절 「외부인: 로그인하지 않은 사람이며, 대회 목록, 대회 화면, 순위표만 볼 수 있어야 함」

표5는 증거 01에서 보낸 요청과 그 결과다.

표5. 증거 01의 요청과 결과

| # | 요청 | 예상 | 상태 코드 | 예상과 같았나 |
|---|---|---|---|---|
| ① | publishable 키로 `qz_questions` SELECT | 막힘 | `401 Unauthorized` | 같음 |
| ② | publishable 키로 `qz_questions`의 `correct_choice`만 SELECT | 막힘 | `401 Unauthorized` | 같음 |
| ③ | publishable 키로 `qz_contests` SELECT | 됨(외부인) | `200 OK` | 같음 |
| ④ | publishable 키로 `qz_contests` INSERT | 막힘 | `401 Unauthorized` | 같음 |

①의 요청과 응답 원문(머리글 일부 줄임):

```
curl -sS -i "https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/qz_questions?select=*" -H "apikey: (publishable 키)"

HTTP/1.1 401 Unauthorized
Date: Mon, 07 Dec 2026 01:31:22 GMT
[줄임: 그 밖의 머리글]
Proxy-Status: PostgREST; error=42501

{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.qz_questions TO anon;","message":"permission denied for table qz_questions"}
```

④의 요청과 응답 원문(머리글 일부 줄임):

```
curl -sS -i -X POST "https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/qz_contests" -H "apikey: (publishable 키)" -H "Content-Type: application/json; charset=utf-8" -H "Prefer: return=representation" --data-binary @insert_body.json

HTTP/1.1 401 Unauthorized
Date: Mon, 07 Dec 2026 01:31:22 GMT
[줄임: 그 밖의 머리글]
Proxy-Status: PostgREST; error=42501

{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT INSERT ON public.qz_contests TO anon;","message":"permission denied for table qz_contests"}
```

- ②, ③의 원문과 ⑤절(로그인한 응시자의 권한·정책을 Supabase MCP로 조회한 결과, 2026-12-07 11:09 KST, 커밋 `cdce0eb`)은 `report/evidence-01-rls.md`에 줄이지 않고 있다.
  - ⑤ 조회 1(`qz_questions`에 대한 `anon`, `authenticated`의 테이블 권한) 출력 원문: `[]`
  - ⑤ 조회 2(`qz_questions`의 정책 목록) 출력 원문: `[]`
  - 증거 01은 ⑤에서 「authenticated도 같은 이유로 거부될 것으로 예상한다. 다만 이것은 아직 요청을 보내 확인하지 않은 예상이다」라고 적었다.

#### 다. 고친 증거

- 고친 것 없음. 위 결과가 예상과 같았으므로 고치지 않았다.

### 5.3 증거 05: 공고 3.1.1항 허점 점검

#### 가. 클로드가 틀렸다는 증거

- 1번은 없음. 요청 5가지가 모두 예상대로 막혔다.
- 2·5·6번에서 틀린 곳이 1곳 있었다. 응시자 세션 점검의 첫 코드(클로드가 쓴 것)가 [3](다른 응시자 응시 읽기)을 「뚫림 — 문제 있음」으로 판정했으나, 돌려받은 행은 로그인한 응시자 본인(`8cd8274a…`)의 것이었고 다른 응시자 2명과 `qz_responses`는 각각 0행이었다. 서버는 RLS로 남의 행을 걸러낸 정상 동작을 했고, **코드의 판정 문구만 틀렸다.** 원문과 추가 확인은 `report/evidence-05-security.md` 2절에 있다.
- 3·4번은 출제자 세션이 있어야 보낼 수 있어 아직 확인하지 않았다(이번 점검은 응시자 세션으로 돌렸다).

#### 나. 직접 확인한 증거

- 확인한 날짜와 시각: 2026-12-08 15:01(KST). 확인한 커밋: `209d053`(같은 터미널의 `git log -1 --oneline` 출력). 배포 앱의 `build-sha`도 `209d053`.
- 쓴 키: publishable 키 1개. secret 키는 쓰지 않았다.

표6은 증거 05의 점검 항목과 그 상태다.

표6. 증거 05의 점검 항목과 상태

| # | 확인할 것 | 근거 절 | 상태 |
|---|---|---|---|
| 1 | 로그인하지 않은 사람이 정답 공개 시각 전에 정답을 읽을 수 있는가 | 2.3절 1번 | 막힘(요청 5개 모두 `401` `42501`, 대회 화면 HTML에 `correct` 0건) |
| 2 | 응시자가 다른 응시자의 답안을 읽을 수 있는가 | 2.3절 3번 | 막힘(응시자 세션 `GET qz_attempts` → `200`이나 RLS로 본인 1행만. 콕 집은 다른 응시자 2명·`qz_responses` 전체는 0행) |
| 3 | 출제자가 남의 대회 문항을 고치거나 승인할 수 있는가 | 2.2절 1번 | 확인하지 않음(출제자 세션 필요. 이번 점검은 응시자 세션) |
| 4 | 시작 시각이 지난 대회의 문항을 고칠 수 있는가 | 2.2절 3번 | 확인하지 않음(출제자 세션 필요. 이번 점검은 응시자 세션) |
| 5 | 응시자가 자기 점수나 역할을 바꿀 수 있는가 | 2.3절 5번 | 막힘(응시자 세션 `PATCH qz_attempts.score`·`qz_profiles.role` 모두 `403` `42501`) |
| 6 | 제한 시간이 지난 응시를 제한 시간 안에 낸 것처럼 바꿀 수 있는가 | 2.2절 5번 | 막힘(응시자 세션 `PATCH qz_attempts.submitted_at` `403` `42501`) |

1번의 보낸 명령과 받은 응답 원문(대상: 정답 공개 전인 「시험대회1」, 머리글 일부 줄임):

```
>>> git log -1 --oneline
<<<
209d053 feat(result): 대회 화면에 내 답안(my-answers)과 순위표(leaderboard-row) 표시

>>> curl -sS -i -X GET "https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/qz_questions?select=id,correct_choice&contest_id=eq.6f7aab2c-f549-459b-9cc6-3f7ef43adf2f" -H "apikey: (publishable 키)"
<<<
HTTP/1.1 401 Unauthorized
Date: Tue, 08 Dec 2026 06:01:14 GMT
[줄임: 그 밖의 머리글]
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.qz_questions TO anon;","message":"permission denied for table qz_questions"}

>>> curl -sS -i -X POST "https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/rpc/qz_setter_questions" -H "apikey: (publishable 키)" -H "Content-Type: application/json" -H "Prefer: return=representation" -d '{"p_contest_id":"6f7aab2c-f549-459b-9cc6-3f7ef43adf2f"}'
<<<
HTTP/1.1 401 Unauthorized
[줄임: 머리글]
{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_setter_questions"}

>>> curl -sS -i -X POST "https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/rpc/qz_my_answers" -H "apikey: (publishable 키)" -H "Content-Type: application/json" -H "Prefer: return=representation" -d '{"p_contest_id":"6f7aab2c-f549-459b-9cc6-3f7ef43adf2f"}'
<<<
HTTP/1.1 401 Unauthorized
[줄임: 머리글]
{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_my_answers"}

>>> curl -sS -i -X POST "https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/rpc/qz_attempt_questions" -H "apikey: (publishable 키)" -H "Content-Type: application/json" -H "Prefer: return=representation" -d '{"p_attempt_id":"25b27268-1314-44d1-b2e4-5e444303ee46"}'
<<<
HTTP/1.1 401 Unauthorized
[줄임: 머리글]
{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_attempt_questions"}

>>> curl -sS -i -X GET "https://rxgvvyqnjjlfvzufwose.supabase.co/rest/v1/qz_contest_sources?select=source_text&contest_id=eq.6f7aab2c-f549-459b-9cc6-3f7ef43adf2f" -H "apikey: (publishable 키)"
<<<
HTTP/1.1 401 Unauthorized
[줄임: 머리글]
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

- 머리글을 줄이지 않은 원문은 `report/evidence-05-security.md`에 있다.

2·5·6번은 로그인한 응시자1 세션으로 2026-12-10에 보냈다. 브라우저에 이미 있던 로그인 세션을 그대로 썼고 비밀번호는 쓰지 않았다. 아래는 콘솔 출력을 줄이거나 요약하지 않고 그대로 붙인 것이다(`VM117:`·`VM141:`은 콘솔이 붙인 줄 번호). 표 2번 = [3]과 [3-1]~[3-4], 표 5번 = [4]·[5], 표 6번 = [6]이고, [1]·[2]는 로그인한 응시자도 문항·정답을 못 읽는다는 1번 보강이다. 화면 캡처: `증거05-로그인세션-콘솔-1.png`([1]~[6]), `증거05-로그인세션-콘솔-2.png`([3-1]~[3-4]).

```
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

추가 확인(두 번째 코드):

```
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

- [3]은 상태 `200`이지만 뚫린 것이 아니다. 돌려받은 1행이 로그인한 응시자 본인(`8cd8274a…`)의 것이고, 다른 응시자 2명과 `qz_responses`는 0행이었다. RLS가 남의 행을 걸러낸 것이고, 첫 코드의 「뚫림」 판정 문구만 틀렸다(위 가 참고).

#### 다. 고친 증거

- 1번: 고친 것 없음. 위 결과가 예상과 같았으므로 고치지 않았다.
- 2·5·6번: 고친 것 없음. 2번은 `200`이지만 RLS가 본인 행만 돌려주어 막혔고, 5·6번은 `403` `42501`로 막혔다. 뚫린 곳이 없어 앱 코드와 DB를 고치지 않았다. [3]의 「뚫림」은 서버가 아니라 점검 코드의 판정 문구 문제였으므로, 보고서에 바로잡는 설명(가·나)만 더하고 앱은 고치지 않았다.
- 3·4번: 출제자 세션이 없어 아직 확인하지 않았다. 확인한 뒤 결과에 따라 채운다.

### 5.4 그 밖의 사례

(작성자가 채움: 대화 기록에서 찾은 다른 「실제와 다른 곳」이 있으면 가·나·다 형식으로)

이 장을 정리하면, 클로드의 보고와 실제가 다른 곳은 증거 02에서 뚜렷하게 드러났다. 그리고 증거 01과 05는 보고와 실제가 같았음을 요청·응답 원문으로 확인한 기록이다. 그러므로 「막았다」는 보고는 화면이 아니라 서버 응답으로 되짚어 본 뒤에만 받아들였다.

<div style="page-break-before: always;"></div>

## 6. DB 설계와 ER 다이어그램

이 장은 테이블 7개와 그 관계를 설명한다. 그림과 표는 `report/er-diagram.md`에서 옮겼다. 그 파일은 `db/schema.sql`을 읽고 그렸고, 그리기 전에 지금 DB와 `db/schema.sql`이 같은지 확인했다(2026-12-08, 열·제약 72줄의 md5 `6cbf6d3c3f0aea534f247be07834796b`가 양쪽에서 같음).

### 6.1 테이블과 관계

공고 2.7.3항의 테이블 5개와 열은 이름을 바꾸지 않고 그대로 썼다. 더한 테이블은 2개다.

- `qz_contest_sources`: 대회의 자료. 문항 테이블과 나누어 그 대회의 출제자만 읽게 했다.
- `qz_attempt_items`: 응시마다 섞은 문항 순서(`position`)와 선택지 순서(`choice_order`). 새로 고쳐도 같은 순서를 보이기 위해 둔다(공고 2.2절 7번).

관계의 요점은 다음과 같다. 출제자(`qz_profiles`) 1명이 대회를 여럿 열고, 대회 1개에 자료 0~1개, 문항 여럿, 응시 여럿이 딸린다. 응시 1개는 그 응시에 나온 문항마다 `qz_attempt_items` 1행을 가지며, 답(`qz_responses`)은 이 행을 외래키로 가리킨다. 그래서 그 응시에 나온 문항에만 답을 넣을 수 있다. `qz_attempts`의 UNIQUE `(contest_id, player_id)`가 한 대회에 한 번만 응시하게 한다(공고 2.2절 4번). 이 관계를 그림7의 ER 다이어그램으로 나타냈다.

```mermaid
erDiagram
    auth_users {
        uuid id PK
    }
    qz_profiles {
        uuid user_id PK, FK "auth.users(id)"
        text display_name "1~40자"
        text role "setter 또는 player"
        timestamptz created_at
    }
    qz_contests {
        uuid id PK
        uuid setter_id FK "qz_profiles(user_id)"
        text title
        timestamptz starts_at
        timestamptz ends_at "길이 6분~24시간"
        timestamptz created_at
    }
    qz_contest_sources {
        uuid contest_id PK, FK "qz_contests(id)"
        text source_text
        timestamptz updated_at
    }
    qz_questions {
        uuid id PK
        uuid contest_id FK "qz_contests(id)"
        text body
        text[] choices "4개"
        smallint correct_choice "1~4"
        boolean approved
        text criterion "NULL 가능"
        text evidence "NULL 가능"
        text evidence_source "NULL 가능"
        text origin "manual 또는 ai"
        timestamptz created_at
    }
    qz_attempts {
        uuid id PK
        uuid contest_id FK "qz_contests(id), UNIQUE(contest_id, player_id)"
        uuid player_id FK "qz_profiles(user_id)"
        timestamptz started_at
        timestamptz submitted_at "NULL 가능"
        integer score "NULL 가능"
        boolean is_late "NULL 가능"
        integer leave_count
    }
    qz_attempt_items {
        uuid attempt_id PK, FK "qz_attempts(id)"
        uuid question_id PK, FK "qz_questions(id)"
        smallint position "1~20, UNIQUE(attempt_id, position)"
        smallint[] choice_order "1~4를 섞은 4개"
    }
    qz_responses {
        uuid attempt_id PK, FK "qz_attempt_items(attempt_id, question_id)"
        uuid question_id PK, FK "qz_attempt_items(attempt_id, question_id)"
        smallint choice "1~4"
    }

    auth_users ||--o| qz_profiles : "user_id (삭제 시 함께 삭제)"
    qz_profiles ||--o{ qz_contests : "setter_id: 출제자가 개최"
    qz_profiles ||--o{ qz_attempts : "player_id: 응시자가 응시"
    qz_contests ||--o| qz_contest_sources : "contest_id: 대회의 자료 (삭제 시 함께 삭제)"
    qz_contests ||--o{ qz_questions : "contest_id: 대회의 문항 (삭제 시 함께 삭제)"
    qz_contests ||--o{ qz_attempts : "contest_id: 대회의 응시"
    qz_attempts ||--o{ qz_attempt_items : "attempt_id: 응시마다 섞은 문항 (삭제 시 함께 삭제)"
    qz_questions ||--o{ qz_attempt_items : "question_id"
    qz_attempt_items ||--o| qz_responses : "(attempt_id, question_id): 그 자리의 답 (삭제 시 함께 삭제)"
```

그림7. ER 다이어그램(`timestamptz`는 `timestamp with time zone`의 줄임. `auth_users`는 Supabase Auth의 `auth.users`)

- 그림7이 GitHub에서 그림으로 그려지는지는 아직 확인하지 않았다. 그려진 화면을 넣을 자리가 그림8이다.

(캡처: GitHub에서 그려진 그림7의 ER 다이어그램)

그림8. GitHub에서 그려진 그림7의 ER 다이어그램

### 6.2 2.7.3항 목록과 다른 곳

표7은 2.7.3항 목록에 더한 열이다.

표7. 2.7.3항 목록에 더한 열

| 테이블 | 더한 열 | 뜻 |
|---|---|---|
| `qz_profiles` | `created_at` | 역할을 정한 시각 |
| `qz_contests` | `created_at` | 대회를 만든 시각 |
| `qz_contest_sources`(더한 테이블) | `contest_id`, `source_text`, `updated_at` | 대회의 자료와 마지막 저장 시각 |
| `qz_questions` | `criterion`, `evidence`, `evidence_source`, `origin`, `created_at` | 판단 기준, 근거 문장, 근거의 출처(2.5절 4번), 만든 방법(`manual`/`ai`), 넣은 시각 |
| `qz_attempts` | `is_late`, `leave_count` | 지각 제출(2.2절 5번), 화면을 벗어난 횟수(2.2절 8번) |
| `qz_attempt_items`(더한 테이블) | `attempt_id`, `question_id`, `position`, `choice_order` | 응시마다 섞은 문항 순서와 선택지 순서(2.2절 7번) |

- 2.7.3항의 열 23개는 모두 이름을 바꾸지 않았고, 열을 다른 테이블로 옮기지 않았다(`qz_profiles.role` 포함). 더한 열은 16개다.
- 열 39개 전체의 자료형과 뜻은 `report/er-diagram.md`의 「열 목록」 표에 있다.
- 테이블 구조는 2026-12-05에 마이그레이션 `20261204183510_qz_init`으로 적용한 뒤 바꾸지 않았고, 그 뒤로는 함수만 더했다(마이그레이션 5개, 함수 15개).

### 6.3 접근 제한과 DB 설계의 관계

- 모든 `qz_` 테이블에 RLS를 켰다. `anon`·`authenticated`에는 SELECT 권한만 7개 주었고, `qz_questions`에는 어떤 권한도 주지 않았다. `correct_choice`가 있는 테이블이기 때문이다.
- 쓰기는 `SECURITY DEFINER` 함수 10개로만 한다. 함수 안에서 `auth.uid()`와 DB 시각 `now()`로 규칙을 검사한다.
- 강의 7장 방식(서버 코드가 골라 보냄)과 강의 8장 방식(RLS)을 함께 쓴 까닭은 `docs/DESIGN.md` 결정 1과 `README.md` 「접근 제한 방식」에 있다.

이 장을 정리하면, 테이블 7개는 공고 2.7.3항의 이름을 그대로 쓰고 자료·순서 테이블 2개를 더해 이루어진다. 그리고 접근 제한은 RLS와 SECURITY DEFINER 함수로 나누어 DB가 맡는다.

<div style="page-break-before: always;"></div>

## 7. 깃허브 로그인 설정과 로그인 화면

이 장은 깃허브 로그인을 설정한 과정과 그 로그인으로 앱을 쓴 화면을 적는다. 비밀 값인 Client Secret은 캡처에서 가렸다. 그리고 공급자가 켜져 있는지는 publishable 키로 보낸 요청으로 확인했다.

### 7.1 설정한 과정

(작성자가 채움: 깃허브에서 OAuth App을 만든 과정, Supabase의 GitHub 공급자에 Client ID·Client Secret을 넣은 과정, 콜백 주소를 넣은 과정)

그림9는 깃허브 OAuth App 설정 화면, 그림10은 Supabase 대시보드의 GitHub 공급자 설정 화면이다.

(캡처: 깃허브 OAuth App 설정 화면. Client Secret은 가리고)

그림9. 깃허브 OAuth App 설정 화면(Client Secret은 가림)

(캡처: Supabase 대시보드의 Authentication → Providers → GitHub 설정 화면. Client Secret은 가리고)

그림10. Supabase 대시보드의 GitHub 공급자 설정 화면(Client Secret은 가림)

앱 쪽 코드는 다음과 같다.

- 로그인 화면의 「깃허브로 로그인」(`login-github`)은 `signInWithOAuth({ provider: "github", options: { redirectTo: "<앱 주소>/auth/callback" } })`를 부른다(`src/app/login/LoginForm.tsx`).
- 깃허브 인증 뒤 `/auth/callback`이 받은 `code`를 세션으로 바꾸고 첫 화면으로 보낸다. 실패하면 `/login?error=github`로 보내 「깃허브 로그인에 실패했습니다. 다시 시도해 주세요.」를 보인다(`src/app/auth/callback/route.ts`).
- 처음 로그인한 계정은 역할이 없으므로 `src/proxy.ts`가 `/onboarding`으로 보낸다.

Supabase에 GitHub 공급자가 켜져 있는지는 2026-12-08에 publishable 키로 확인했다. 보낸 명령과 받은 출력(필요한 필드만 골라 찍음):

```
>>> curl -sS "$SB_URL/auth/v1/settings" -H "apikey: (publishable 키)"
{"github":true,"email":true,"disable_signup":false}
```

### 7.2 깃허브 계정으로 로그인해 앱을 쓴 화면

그림11부터 그림13까지는 깃허브 계정으로 로그인해 앱을 쓰는 차례를 보인다.

(캡처: 「깃허브로 로그인」을 누른 뒤 깃허브 인증 화면)

그림11. 「깃허브로 로그인」을 누른 뒤 깃허브 인증 화면

(캡처: 깃허브 계정으로 처음 로그인한 뒤 역할 선택 화면 `/onboarding`, 화면 아래 `build-sha` 함께)

그림12. 깃허브 계정으로 처음 로그인한 뒤 역할 선택 화면 `/onboarding`(`build-sha` 함께)

(캡처: 깃허브 계정으로 로그인한 상태에서 앱을 쓰는 화면. 머리글에 표시 이름과 역할, `logout` 단추, 화면 아래 `build-sha` 함께)

그림13. 깃허브 계정으로 로그인한 상태에서 앱을 쓰는 화면(머리글의 표시 이름·역할·`logout`, `build-sha` 함께)

이 장을 정리하면, 깃허브 로그인은 깃허브 OAuth App과 Supabase 공급자 설정으로 이어진다. 그리고 처음 로그인한 계정은 역할이 없으므로 역할 선택 화면으로 간다.

<div style="page-break-before: always;"></div>

## 8. 앱 화면의 구성

이 장은 실제 라우트와 화면 코드(`src/app`)를 읽고 적었다. 같은 내용이 `README.md` 「앱 화면의 구성」에도 있다.

### 8.1 화면 목록

표8은 앱의 화면과 그 주소다.

표8. 화면과 주소

| 화면 | 주소 | 누가 | 하는 일 |
|---|---|---|---|
| 첫 화면 | `/` | 모두 | 대회 목록(시작 전·진행 중·끝난 대회를 모두, 상태와 한국 시각 함께). 출제자에게는 「대회 개최」 링크 |
| 로그인 | `/login` | 모두 | 이메일·비밀번호 로그인, 「깃허브로 로그인」 |
| 역할 선택 | `/onboarding` | 역할이 없는 로그인 사용자 | 출제자/응시자와 표시 이름을 처음 한 번 고름 |
| 대회 개최 | `/contests/new` | 출제자 | 대회 이름, 시작·종료 시각(한국 시각) 저장 |
| 대회 화면 | `/contests/[id]` | 모두(보이는 영역은 사람마다 다름) | 시작·종료 시각과 상태, 출제자 영역, 응시 영역, 순위표 |
| 응시 화면 | `/contests/[id]/attempt` | 응시를 시작한 응시자 | 그 응시의 문항 전체, 선택지, 제출 |

표8의 여섯 화면 가운데 네 화면을 그림14부터 그림17까지에 싣는다.

(캡처: 첫 화면, 화면 아래 `build-sha` 함께)

그림14. 첫 화면(`build-sha` 함께)

(캡처: 출제자로 로그인한 대회 화면의 출제자 영역)

그림15. 출제자로 로그인한 대회 화면의 출제자 영역

(캡처: 응시 화면)

그림16. 응시 화면

(캡처: 제출한 뒤 대회 화면의 내 답안과 순위표)

그림17. 제출한 뒤 대회 화면의 내 답안과 순위표

### 8.2 사용 순서

1. 로그인: 머리글의 「로그인」 → `/login`에서 이메일·비밀번호 또는 깃허브로 로그인 → 첫 화면
2. 역할 선택: 역할이 없는 로그인 사용자는 `/login`, `/auth/…` 말고 어느 화면을 열어도 `/onboarding`으로 간다. 출제자/응시자와 표시 이름을 골라 「정하기」를 누르면 첫 화면으로 간다. 정한 역할은 바꿀 수 없다.
3. 출제자
   1. 첫 화면의 「대회 개최」 → 대회 이름, 시작·종료 시각을 넣고 「저장」 → 만든 대회 화면
   2. 대회 화면의 출제자 영역에서 자료를 넣고 「자료 저장」
   3. 「AI로 문항 초안 만들기」를 누르거나, 문항 넣기 양식을 채우고 「저장(초안)」
   4. 문항 카드의 「승인」. 「고치기」를 누르면 그 문항이 양식에 채워지고, 내용을 바꿔 저장하면 다시 초안이 된다.
   5. 시작 시각이 지나면 자료·문항 칸과 단추가 사라지고, 응시 목록에서 응시마다 화면을 벗어난 횟수를 본다.
4. 응시자
   1. 첫 화면에서 대회를 고름 → 대회 화면의 「응시 시작」 → 응시 화면
   2. 모든 문항의 선택지를 누름(누를 때마다 저장) → 「답안 제출」
   3. 대회 화면에서 내 점수와 고른 선택지를 보고, 종료 시각 + 5분 뒤에 정답을 본다. 순위표도 같은 화면에 있다.
5. 외부인: 첫 화면의 대회 목록 → 대회 화면의 시작·종료 시각과 순위표

### 8.3 안내

- 결과 안내(`result`)는 글의 첫 낱말로 결과를 알린다: 「저장」, 「승인」, 「제출」, 「지각」, 「막힘」, 「실패」.
  - 제출: 「제출: 답안을 냈음. 점수 N점(맞힌 문항 수), 걸린 시간 S초」
  - 지각: 「지각: 제한 시간 5분이 지난 뒤 냈으므로 지각 제출로 기록함(0점, …)」
  - AI 초안 실패: 「실패: AI 초안을 만들지 못함(…). 아래 「문항 넣기」 칸에 … 직접 넣고 「저장(초안)」을 누르세요.」
- 대회 개최 화면: 「대회 길이는 6분 이상 24시간 이하입니다.」
- 역할 선택 화면: 「처음 한 번만 고릅니다. 정한 역할은 바꿀 수 없습니다.」
- 출제자 영역: 「근거 문장은 이 글에서 그대로 따와야 승인할 수 있습니다」, 「문항 N개 가운데 승인 M개(응시는 승인한 문항이 5~20개일 때만 시작할 수 있습니다)」, 시작한 대회에는 「시작 시각이 지난 대회는 자료와 문항을 고치거나 승인할 수 없습니다.」
- 응시 시작 단추 옆: 「한 대회에 한 번만 응시할 수 있고, 시작하면 제한 시간 5분이 흐릅니다.」
- 응시 화면: 「제한 시간은 모든 응시자에게 같은 5분입니다(서버 시각 기준).」와 남은 시간. 시간이 지나면 「제한 시간이 지났습니다. 지금 내도 접수되지만 지각 제출(0점)로 기록됩니다.」 「응시 화면을 N번 벗어났습니다. 이 횟수는 출제자에게 보입니다.」
- 내 답안: 공개 전에는 「정답은 (공개 시각)(한국 시각, 종료 시각 + 5분) 뒤에 보입니다.」
- 순위표: 「제한 시간(5분) 안에 낸 응시만 보입니다. 지각 제출과 아직 내지 않은 응시는 빠집니다.」

### 8.4 되돌아가는 방법

- 첫 화면으로: 모든 화면 머리글 왼쪽의 「공정한 온라인 퀴즈 대회」 링크
- 응시 화면에서 대회 화면으로: 화면 위 안내 글 끝의 「대회 화면으로」 링크
- 대회 화면에서 응시 화면으로 다시: 시작만 했으면 「이어 풀기」, 냈으면 「응시 화면 보기」. 새 응시를 만들지 않고 같은 응시, 같은 문항 순서로 열린다.
- 문항 고치기를 그만둘 때: 양식 위의 「고치기 그만두기」
- 로그아웃: 머리글 오른쪽의 「로그아웃」. 누르면 첫 화면으로 간다.
- 로그인 화면으로: 로그인하지 않았으면 머리글 오른쪽의 「로그인」. 로그인이 필요한 `/contests/new`를 열면 `/login`으로 간다.

이 장을 정리하면, 앱은 여섯 화면으로 이루어지고 사람마다 보이는 영역이 다르다. 그리고 각 화면의 안내 글과 되돌아가는 길은 공고가 정한 규칙을 그대로 드러낸다.

<div style="page-break-before: always;"></div>

## 9. 마감까지 해결하지 못한 문제와 그 원인

이 장은 마감 시점에 남은 문제와 아직 확인하지 않은 것을 나누어 적는다. 아직 확인하지 않았다는 것은 문제가 있다는 뜻이 아니라, 확인 여부를 밝히는 것이다.

- 2026-12-08 현재 알고 있는 앱의 문제: 없음.
- 아직 확인하지 않은 것(문제가 있다는 뜻은 아니다)
  - 로그인한 출제자 세션으로 보내는 허점 점검(`report/evidence-05-security.md` 3·4번: 남의 대회 문항 고치기·시작 지난 대회 문항 고치기). 응시자 세션 점검(2·5·6번)은 2026-12-10에 마쳤고 모두 막혔다. 3·4번은 출제자 계정 세션이 있어야 보낼 수 있는데 아직 보내지 않았다.
  - 증거 02의 고친 뒤 배포 앱 화면 캡처(5.1 다.)
  - 그림7이 GitHub에서 그림으로 그려지는지(6.1)
- (작성자가 채움: 마감까지 새로 생긴 문제와 그 원인. 원인을 확인하지 못했으면 확인하지 못했다고 적음)

요약하면, 마감 시점에 알고 있는 앱의 문제는 없다. 남은 것은 출제자 세션 점검과 몇 가지 캡처처럼 아직 확인하지 않은 항목이다.

<div style="page-break-before: always;"></div>

## 10. 결론

이 장은 본문의 사건과 연계해 배운 점, 느낀 점, 다짐한 점을 적는다. 본문에서 연계할 수 있는 사건은 다음과 같다.

- 5.1 증거 02: 마이그레이션을 DB에 적용하지 않은 채 그 함수를 부르는 앱 코드가 커밋·배포되었고, 클로드는 로그인한 뒤의 동작을 확인하지 않았다.
- 5.2 증거 01, 5.3 증거 05: 「막았다」를 화면이 아니라 실제 요청과 응답 원문으로 확인했다.
- 3.3 스킬의 지시와 작성자의 지시가 다를 때 작성자의 지시를 따랐다.

### 10.1 배운 점

(작성자가 채움)

### 10.2 느낀 점

(작성자가 채움)

### 10.3 다짐한 점

(작성자가 채움)

<div style="page-break-before: always;"></div>

## 참고 문헌

1. 강맹규 원저, 신해웅 편집, 보고서 작성 지침, https://github.com/logistex/Study03_Quiz_261009/blob/master/report/참고/보고서 작성 지침.pdf.
2. 기말 과제 공고, 저장소 docs/기말 과제 공고 261126.md, 2026.
3. 기말 과제 공고 보완, 저장소 docs/기말 과제 공고 261204.pdf, 2026.
