-- 작성일시: 2026-12-07 18:49 (KST)
-- 내 답안(공고 2.3절 2번·3번, 2.6.7항, DESIGN 결정 2의 3번).
-- - 자기 응시가 제출된 뒤에만 행을 돌려준다. 남의 응시는 어떤 경우에도 돌려주지 않는다(2.3절 3번).
-- - 정답(correct_choice와 그 글)은 서버 시각 now()가 정답 공개 시각(종료 시각 + 5분, qz_reveal_at) 이상일 때만 채운다.
--   그 전에는 NULL이다. 맞고 틀림을 나타내는 열은 두지 않는다(화면이 공개 뒤에만 비교한다).
-- - 읽기만 한다. 답안·점수를 바꾸는 길은 만들지 않는다(2.3절 5번).
create or replace function public.qz_my_answers(p_contest_id uuid)
returns table (
  "position" smallint, body text,
  my_choice smallint, my_choice_text text,
  correct_choice smallint, correct_choice_text text,
  revealed boolean, reveal_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select i."position",
         q.body,
         r.choice,
         q.choices[r.choice],
         case when v.revealed then q.correct_choice end,
         case when v.revealed then q.choices[q.correct_choice] end,
         v.revealed,
         v.reveal_at
    from public.qz_attempts a
    join public.qz_contests c on c.id = a.contest_id
    cross join lateral (
      select public.qz_reveal_at(c.ends_at) as reveal_at,
             now() >= public.qz_reveal_at(c.ends_at) as revealed
    ) v
    join public.qz_attempt_items i on i.attempt_id = a.id
    join public.qz_questions q on q.id = i.question_id
    left join public.qz_responses r on r.attempt_id = a.id and r.question_id = i.question_id
   where a.contest_id = p_contest_id
     and a.player_id = (select auth.uid())
     and a.submitted_at is not null
   order by i."position"
$$;

revoke all on function public.qz_my_answers(uuid) from public, anon, authenticated;
grant execute on function public.qz_my_answers(uuid) to authenticated;
