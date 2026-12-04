---
description: 고치기 전 상태를 커밋하고, 그 커밋 번호와 문제 설명을 증거 파일 틀로 남긴다
argument-hint: <무엇이 실제와 달랐는지 한 줄>
---
<!-- 작성일시: 2026-12-05 03:11 (KST) -->

고치기 전 상태를 남긴다. 이 명령에서는 아무것도 고치지 않는다.

문제: $ARGUMENTS

1. `git status --short`를 실행해 출력 원문을 보인다.
2. 커밋하지 않은 변경이 있으면 그대로 커밋한다. 메시지는 `chore: 고치기 전 상태 - $ARGUMENTS`로 하고, 키·비밀번호가 든 파일(`.env*` 등)이 끼어 있으면 커밋하지 말고 멈춰서 알린다.
3. 같은 터미널에서 `git log -1 --oneline`을 실행해 출력 원문을 보인다.
4. PowerShell로 KST 시각을 구한다: `[System.TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow, 'Korea Standard Time').ToString('yyyyMMdd-HHmm')`
5. `report/evidence/<그 시각>-<짧은 이름>.md`를 만들고 아래 틀을 채운다. 모르는 칸은 비워 둔다.

```markdown
<!-- 작성일시: <YYYY-MM-DD HH:MM> (KST) -->
# <문제 한 줄>

- 고치기 전 커밋: <git log -1 --oneline 출력>
- 틀린 곳(파일:줄):
- 가. 클로드가 틀렸다는 증거(세션 이름·시각 또는 커밋):
- 가. 규칙을 알린 곳:
- 나. 직접 확인한 증거(명령과 출력 원문):
- 다. 고친 커밋:
```

6. 만든 파일 경로와 3번 출력을 보고한다. 「고쳤다」고 말하지 않는다.
