<!-- 작성일시: 2026-12-08 16:11 (KST) -->
# DB 설계: ER 다이어그램

공고 3.3절 6번(보고서에서 DB 설계를 ER 다이어그램 등으로 설명)을 위한 그림과 표다.

## 이 그림의 근거

- `db/schema.sql`(커밋 `31fbd63` 판)의 `create table` 7개를 읽고 그렸다.
- 그리기 전에 지금 DB와 `db/schema.sql`이 같은지 확인했다(2026-12-08 KST).
  - Supabase MCP `execute_sql`로 `qz_` 테이블의 열(이름, 자료형, NOT NULL, 기본값)과 제약(`pg_get_constraintdef`)을 한 줄씩 뽑아 바이트 순으로 늘어놓고 md5를 냈다.
  - `db/schema.sql`의 `create table` 블록도 같은 형식의 줄로 바꿔 md5를 냈다.
  - 결과: DB는 테이블 7개, 열 39개, 제약 33개, 줄 72개에 md5 `6cbf6d3c3f0aea534f247be07834796b`. `db/schema.sql`도 테이블 7개, 줄 72개에 md5 `6cbf6d3c3f0aea534f247be07834796b`. 둘이 같다.
- 이전 그림 `report/mermaid-diagram-2026-12-03-195139.png`는 2026-12-03에 만든 것으로 지금 DB와 다르다. 기록으로 지우지 않고 둔다.

## 그림

- 자료형 `timestamptz`는 `timestamp with time zone`을 줄여 적은 것이다(Mermaid는 자료형에 빈칸을 쓸 수 없다).
- `auth_users`는 Supabase Auth의 `auth.users` 테이블이다. `qz_` 테이블이 아니지만 `qz_profiles.user_id`가 가리키므로 함께 그렸다. 열은 가리키는 `id`만 적었다.
- 관계 기호: `||--o{`는 1 대 0개 이상, `||--o|`는 1 대 0개 또는 1개.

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

## 기본키와 외래키

| 테이블 | 기본키 | 외래키 → 가리키는 곳 | 그 밖의 UNIQUE |
|---|---|---|---|
| `qz_profiles` | `user_id` | `user_id` → `auth.users(id)` ON DELETE CASCADE | |
| `qz_contests` | `id` | `setter_id` → `qz_profiles(user_id)` | |
| `qz_contest_sources` | `contest_id` | `contest_id` → `qz_contests(id)` ON DELETE CASCADE | |
| `qz_questions` | `id` | `contest_id` → `qz_contests(id)` ON DELETE CASCADE | |
| `qz_attempts` | `id` | `contest_id` → `qz_contests(id)`, `player_id` → `qz_profiles(user_id)` | `(contest_id, player_id)`(`qz_attempts_once`) |
| `qz_attempt_items` | `(attempt_id, question_id)` | `attempt_id` → `qz_attempts(id)` ON DELETE CASCADE, `question_id` → `qz_questions(id)` | `(attempt_id, position)` |
| `qz_responses` | `(attempt_id, question_id)` | `(attempt_id, question_id)` → `qz_attempt_items(attempt_id, question_id)` ON DELETE CASCADE | |

- `qz_responses`의 외래키가 `qz_questions`가 아니라 `qz_attempt_items`를 가리키므로, 그 응시에 나온 문항에만 답을 넣을 수 있다.
- `qz_attempts_once`가 한 응시자가 한 대회에 한 번만 응시하게 한다(공고 2.2절 4번).

## 열 목록

「2.7.3항」 칸이 「있음」이면 공고 2.7.3항 목록에 있는 열이고, 「더함」이면 이 앱이 더한 열이다. 2.7.3항의 열은 23개 모두 이름을 바꾸지 않았다. 더한 열은 16개다(더한 테이블 2개의 열 7개 포함).

| 테이블 | 열 | 자료형 | 뜻 | 2.7.3항 |
|---|---|---|---|---|
| `qz_profiles` | `user_id` | `uuid` | 로그인한 사용자의 고유 번호(`auth.users.id`) | 있음 |
| `qz_profiles` | `display_name` | `text` | 순위표 등에 보이는 이름(1~40자) | 있음 |
| `qz_profiles` | `role` | `text` | 역할. `setter`(출제자) 또는 `player`(응시자) | 있음 |
| `qz_profiles` | `created_at` | `timestamp with time zone` | 역할을 정한 시각 | 더함 |
| `qz_contests` | `id` | `uuid` | 대회 번호 | 있음 |
| `qz_contests` | `setter_id` | `uuid` | 대회를 연 출제자(`qz_profiles.user_id`) | 있음 |
| `qz_contests` | `title` | `text` | 대회 이름 | 있음 |
| `qz_contests` | `starts_at` | `timestamp with time zone` | 시작 시각 | 있음 |
| `qz_contests` | `ends_at` | `timestamp with time zone` | 종료 시각(시작부터 6분~24시간) | 있음 |
| `qz_contests` | `created_at` | `timestamp with time zone` | 대회를 만든 시각 | 더함 |
| `qz_contest_sources` | `contest_id` | `uuid` | 자료가 딸린 대회(대회마다 1개) | 더함 |
| `qz_contest_sources` | `source_text` | `text` | 대회의 자료. 근거 문장은 이 글에 그대로 있어야 승인됨 | 더함 |
| `qz_contest_sources` | `updated_at` | `timestamp with time zone` | 자료를 마지막으로 저장한 시각 | 더함 |
| `qz_questions` | `id` | `uuid` | 문항 번호 | 있음 |
| `qz_questions` | `contest_id` | `uuid` | 문항이 딸린 대회 | 있음 |
| `qz_questions` | `body` | `text` | 문항 본문 | 있음 |
| `qz_questions` | `choices` | `text[]` | 선택지 4개의 배열(출제자가 넣은 순서) | 있음 |
| `qz_questions` | `correct_choice` | `smallint` | 정답 선택지 번호 1~4(섞기 전 번호) | 있음 |
| `qz_questions` | `approved` | `boolean` | 승인했는지. 넣을 때와 내용을 고칠 때는 `false`가 됨 | 있음 |
| `qz_questions` | `criterion` | `text` | 판단 기준(최상급 표현이 있으면 필수) | 더함 |
| `qz_questions` | `evidence` | `text` | 근거 문장(자료에서 그대로 따온 문장) | 더함 |
| `qz_questions` | `evidence_source` | `text` | 근거의 출처 | 더함 |
| `qz_questions` | `origin` | `text` | 문항을 만든 방법. `manual`(손으로) 또는 `ai`(AI 초안) | 더함 |
| `qz_questions` | `created_at` | `timestamp with time zone` | 문항을 넣은 시각 | 더함 |
| `qz_attempts` | `id` | `uuid` | 응시 번호 | 있음 |
| `qz_attempts` | `contest_id` | `uuid` | 응시한 대회 | 있음 |
| `qz_attempts` | `player_id` | `uuid` | 응시한 응시자 | 있음 |
| `qz_attempts` | `started_at` | `timestamp with time zone` | 응시를 시작한 서버 시각 | 있음 |
| `qz_attempts` | `submitted_at` | `timestamp with time zone` | 답안을 낸 서버 시각(내기 전에는 NULL) | 있음 |
| `qz_attempts` | `score` | `integer` | 점수 = 맞힌 문항 수. 지각 제출은 0(내기 전에는 NULL) | 있음 |
| `qz_attempts` | `is_late` | `boolean` | 제한 시간 5분이 지난 뒤 냈는지(내기 전에는 NULL) | 더함 |
| `qz_attempts` | `leave_count` | `integer` | 응시 중 응시 화면을 벗어난 횟수 | 더함 |
| `qz_attempt_items` | `attempt_id` | `uuid` | 어느 응시의 문항인지 | 더함 |
| `qz_attempt_items` | `question_id` | `uuid` | 어느 문항인지 | 더함 |
| `qz_attempt_items` | `position` | `smallint` | 그 응시에서 문항이 보이는 순서(1~20, 섞은 결과) | 더함 |
| `qz_attempt_items` | `choice_order` | `smallint[]` | 선택지를 보이는 순서. k번째 값이 k번째 자리에 놓을 원래 선택지 번호 | 더함 |
| `qz_responses` | `attempt_id` | `uuid` | 어느 응시의 답인지 | 있음 |
| `qz_responses` | `question_id` | `uuid` | 어느 문항의 답인지 | 있음 |
| `qz_responses` | `choice` | `smallint` | 고른 선택지 번호 1~4(섞기 전 번호) | 있음 |
