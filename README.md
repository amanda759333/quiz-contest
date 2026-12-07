<!-- 작성일시: 2026-12-05 02:18 (KST) -->

# 공정한 온라인 퀴즈 대회 웹 앱

기말 과제(공고: `docs/기말 과제 공고 261126.md`, 12/04 보완 `docs/기말 과제 공고 261204.pdf`)로 만드는 퀴즈 대회 웹 앱이다.

> 이 문서는 2026-12-05 현재 아는 것만 적었다. 아직 앱 코드, DB, 배포가 없다. 모르는 칸은 「마감 전 채움」으로 두었다.

## 주소와 제출자

| 항목 | 값 |
|---|---|
| 배포 주소 | https://quiz-contest-six.vercel.app |
| 저장소 주소 | https://github.com/amanda759333/quiz-contest (`git remote -v`의 `origin`) |
| 제출자 | 1917 권정원 |

## 문서 경로

공고 3.3절 2번의 기본 경로를 그대로 쓴다.

| 문서 | 경로 | 지금 상태 |
|---|---|---|
| PRD | `docs/PRD.md` | 있음 |
| 설계 | `docs/DESIGN.md` | 있음 |
| 구현 계획 | `docs/PLAN.md` | 있음 |
| 시험 계획 | `docs/TEST-PLAN.md` | 있음 |
| 커스텀 명령어 | `.claude/commands/`(기본 경로) | 있음(`before-fix.md`, `notice-check.md`) |

## 접근 제한 방식

2가지 방식을 함께 씀(강의 7장 방식 + 강의 8장 방식). 까닭과 내용은 `docs/DESIGN.md` 결정 1에 있다.

- 이것은 설계에서 정한 방식이다. 아직 구현하지 않았다.

## DB 구조(2.7.3항 목록과 다른 곳)

- **2.7.3항 테이블·열 이름을 바꾼 곳**: 바꾼 것 없음.
- **더한 테이블과 열**: 2026-12-05에 Supabase 프로젝트 `rxgvvyqnjjlfvzufwose`에 적용했다(마이그레이션 `20261204183510_qz_init`). 아래 목록은 실제 DB에서 내보낸 `db/schema.sql`에 있는 것 가운데 2.7.3항 목록에 없는 것이다.

  `db/schema.sql`의 `create table` 7개를 파일에 적힌 순서대로 옮겼다. 열 이름도 파일 순서대로다. **굵게** 적은 것이 2.7.3항 목록에 없어서 더한 것이다.

  | 테이블 | 열 | `db/schema.sql` 줄 |
  |---|---|---|
  | `qz_profiles` | `user_id`, `display_name`, `role`, **`created_at`** | 15–24 |
  | `qz_contests` | `id`, `setter_id`, `title`, `starts_at`, `ends_at`, **`created_at`** | 26–37 |
  | **`qz_contest_sources`**(더한 테이블) | `contest_id`, `source_text`, `updated_at` | 39–45 |
  | `qz_questions` | `id`, `contest_id`, `body`, `choices`, `correct_choice`, `approved`, **`criterion`**, **`evidence`**, **`evidence_source`**, **`origin`**, **`created_at`** | 47–65 |
  | `qz_attempts` | `id`, `contest_id`, `player_id`, `started_at`, `submitted_at`, `score`, **`is_late`**, **`leave_count`** | 67–84 |
  | **`qz_attempt_items`**(더한 테이블) | `attempt_id`, `question_id`, `position`(파일에는 `"position"`으로 적힘), `choice_order` | 86–97 |
  | `qz_responses` | `attempt_id`, `question_id`, `choice`(더한 열 없음) | 99–106 |

- **실제 DB에서 내보낸 구조**: `db/schema.sql`

## 앱 화면의 구성

아래는 설계(`docs/DESIGN.md` 2장, 결정 9~11)를 옮긴 것이다. **앱을 아직 만들지 않았으므로 실제 화면으로 확인한 내용이 아니다.** 앱을 만든 뒤 실제 화면과 맞춰 고친다.

### 사용 순서(역할별)

- **출제자**
  1. `/login`에서 로그인 → 첫 화면의 대회 개최 링크 → 대회 이름, 시작·종료 시각을 넣고 저장
  2. 대회 화면에서 자료를 넣어 저장 → 문항 넣기 양식으로 문항을 저장(또는 AI 초안) → 초안 카드에서 승인
  3. 대회가 시작되면 대회 화면의 응시 목록에서 응시마다 화면을 벗어난 횟수를 본다.
- **응시자**
  1. 로그인 → 첫 화면 대회 목록에서 대회를 고름 → 대회 화면에서 응시 시작
  2. 응시 화면에서 모든 문항의 답을 고르고 제출(제한 시간 5분)
  3. 대회 화면에서 내 점수와 순위표를 보고, 정답 공개 시각(종료 + 5분) 뒤에 정답을 본다.
- **외부인(로그인하지 않음)**: 첫 화면 대회 목록 → 대회 화면에서 순위표를 본다.

### 안내

- 제출, 지각, 막힘, AI 초안 실패는 화면의 결과 안내(`result`)에 「제출」, 「지각」, 「막힘」, 「실패」로 시작하는 글로 보인다.
- 응시 화면에는 「응시 화면을 N번 벗어났습니다. 이 횟수는 출제자에게 보입니다.」를 보인다.

### 되돌아가는 방법

마감 전 채움(설계에 아직 정하지 않았다).

## 마감까지 해결하지 못한 문제

마감 전 채움
