---
name: testid-check
description: 배포 앱이나 로컬 앱의 화면마다 data-testid 표지를 점검하는 절차. 화면을 새로 만들었거나 고친 뒤, 표지가 공고 2.6절 45개 이름과 맞는지, 그 화면에 있어야 할 표지가 다 있는지, 입력 칸 표지가 화면에 1개씩인지 확인할 때 쓴다.
---
<!-- 작성일시: 2026-12-05 03:11 (KST) -->

# 표지 점검 절차

## 1. 어느 화면에 무엇이 있어야 하는가

`docs/PLAN.md`의 「화면 목록과 표지」 표가 기준이다. 점검할 화면의 줄을 먼저 읽는다.

## 2. 공고 점검 코드 실행

Playwright MCP로 그 화면을 연 뒤 `browser_evaluate`로 공고 2.6.11항의 점검 코드를 그대로 실행한다. 코드는 `docs/기말 과제 공고 261126.md` 2.6.11항에 있다. 고쳐 쓰지 않는다.

- ① 줄: 이 화면에 있는 공고 표지. 1번 표의 표지가 모두 있어야 한다.
- ② 줄: 공고에 없는 이름. 「없음」이어야 한다.

## 3. 중복 점검(대회 화면, 출제자로 로그인)

초안 카드가 2개 이상 있는 상태에서 아래를 실행한다.

```js
['question-body','question-choice-1','question-choice-2','question-choice-3','question-choice-4',
 'question-correct','question-criterion','question-evidence','question-evidence-source']
  .map(t => [t, document.querySelectorAll(`[data-testid="${t}"]`).length])
```

모두 `1`이어야 한다(공고 2.6.10항 「양식 1개」, 설계 결정 11).

## 4. 응시 화면 구조 점검(응시자, 응시 중)

```js
({
  questions: document.querySelectorAll('[data-testid="attempt-question"]').length,
  orphanChoices: [...document.querySelectorAll('[data-testid="answer-choice"]')]
    .filter(e => !e.closest('[data-testid="attempt-question"]')).length,
  perQuestion: [...document.querySelectorAll('[data-testid="attempt-question"]')]
    .map(q => q.querySelectorAll('[data-testid="answer-choice"]').length),
})
```

`questions`는 승인 문항 수, `orphanChoices`는 `0`, `perQuestion`은 모두 `4`여야 한다(공고 2.6.6항).

## 5. 기록

- 실행한 코드와 출력 원문을 그대로 남긴다.
- 배포 앱이면 `build-sha`가 보이게 캡처한다. 로컬이면 같은 화면이나 바로 앞뒤에 `git log -1 --oneline`이 보이게 한다(공고 3.3절 5번 나.).
- 이 점검은 표지만 본다. 통과해도 채점 통과를 뜻하지 않는다(공고 2.6.11항).
