-- 작성일시: 2026-12-07 18:28 (KST)
-- 응시 시작, 응시 화면 문항, 답 저장, 제출, 화면 이탈 기록, 출제자의 응시 목록
-- (공고 2.1절, 2.2절 3~8번, 2.3절 1번, 2.6.6항, DESIGN 결정 2·3·4·5·7·9)
-- - 모든 시간 판정은 DB의 now()로 한다. 브라우저가 보낸 시각을 받는 매개변수는 없다.
-- - 응시자에게 문항을 주는 qz_attempt_questions는 correct_choice를 돌려주지 않는다(2.3절 1번).
-- - 테이블에는 쓰기 권한이 없다. 쓰기는 모두 아래 SECURITY DEFINER 함수로만 한다.

-- 응시 시작(결정 4). 이미 시작한 미제출 응시가 있으면 시각 검사 없이 그 응시를 돌려준다(이어 풀기, 2.2절 4번·5번).
create or replace function public.qz_start_attempt(p_contest_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
  v_submitted timestamptz;
  v_setter uuid;
  v_starts timestamptz;
  v_ends timestamptz;
  v_n int;
begin
  if v_uid is null then
    raise exception '막힘: 로그인해야 함';
  end if;

  select id, submitted_at into v_id, v_submitted
    from public.qz_attempts where contest_id = p_contest_id and player_id = v_uid;
  if found then
    if v_submitted is not null then
      raise exception '막힘: 이미 응시함(한 대회에 한 번만 응시할 수 있음)';
    end if;
    return v_id;
  end if;

  select setter_id, starts_at, ends_at into v_setter, v_starts, v_ends
    from public.qz_contests where id = p_contest_id;
  if not found then
    raise exception '막힘: 대회가 없음';
  end if;
  if v_setter = v_uid then
    raise exception '막힘: 자기가 만든 대회에는 응시할 수 없음';
  end if;
  if not exists (select 1 from public.qz_profiles where user_id = v_uid and role = 'player') then
    raise exception '막힘: 응시자만 응시할 수 있음';
  end if;
  if now() < v_starts then
    raise exception '막힘: 대회가 아직 시작하지 않음';
  end if;
  if now() >= v_ends then
    raise exception '막힘: 대회가 끝남';
  end if;
  select count(*) into v_n from public.qz_questions where contest_id = p_contest_id and approved;
  if v_n not between 5 and 20 then
    raise exception '막힘: 승인한 문항이 5개 이상 20개 이하일 때만 응시할 수 있음(지금 %개)', v_n;
  end if;

  -- 유일 제약 (contest_id, player_id)가 동시에 온 두 번째 요청을 막는다.
  insert into public.qz_attempts (contest_id, player_id, started_at)
  values (p_contest_id, v_uid, now())
  on conflict (contest_id, player_id) do nothing
  returning id into v_id;

  if v_id is null then
    select id, submitted_at into v_id, v_submitted
      from public.qz_attempts where contest_id = p_contest_id and player_id = v_uid;
    if v_submitted is not null then
      raise exception '막힘: 이미 응시함(한 대회에 한 번만 응시할 수 있음)';
    end if;
    return v_id;
  end if;

  -- 문항 순서와 문항별 선택지 순서를 섞어 저장한다(결정 3, 2.2절 7번).
  -- choice_order[k] = 보이는 k번째 자리에 놓을 원래 선택지 번호. lateral이 q를 참조해 문항마다 따로 섞는다.
  insert into public.qz_attempt_items (attempt_id, question_id, position, choice_order)
  select v_id, q.id, (row_number() over (order by random()))::smallint, s.ord
    from public.qz_questions q
   cross join lateral (
     select array_agg(n::smallint order by random()) as ord
       from generate_series(1, 4) as n
      where q.id is not null
   ) s
   where q.contest_id = p_contest_id and q.approved;

  return v_id;
end
$$;

-- 응시 화면의 문항(결정 2·3·9). 자기 응시면 시각과 제출 여부에 상관없이 같은 순서로 돌려준다.
-- 돌려주는 것: 보이는 순서, 문항 id, 본문, 섞은 순서의 선택지([{no: 원래 번호, text}]), 저장해 둔 내 답.
-- correct_choice, 판단 기준, 근거, 출처는 돌려주지 않는다. 자기 응시가 아니면 0행이다.
create or replace function public.qz_attempt_questions(p_attempt_id uuid)
returns table ("position" smallint, question_id uuid, body text, choices jsonb, chosen smallint)
language sql
stable
security definer
set search_path = ''
as $$
  select i."position",
         q.id,
         q.body,
         (select jsonb_agg(jsonb_build_object('no', o.no, 'text', q.choices[o.no]) order by o.k)
            from unnest(i.choice_order) with ordinality as o(no, k)),
         r.choice
    from public.qz_attempt_items i
    join public.qz_attempts a on a.id = i.attempt_id
    join public.qz_questions q on q.id = i.question_id
    left join public.qz_responses r on r.attempt_id = i.attempt_id and r.question_id = i.question_id
   where i.attempt_id = p_attempt_id
     and a.player_id = (select auth.uid())
   order by i."position"
$$;

-- 자기 응시를 잠가 읽고 검사한다. 내부용이라 클라이언트에게 실행 권한을 주지 않는다.
create or replace function public.qz_assert_own_open_attempt(p_attempt_id uuid)
returns public.qz_attempts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_a public.qz_attempts;
begin
  if v_uid is null then
    raise exception '막힘: 로그인해야 함';
  end if;
  select * into v_a from public.qz_attempts where id = p_attempt_id for update;
  if not found or v_a.player_id <> v_uid then
    raise exception '막힘: 자기 응시만 다룰 수 있음';
  end if;
  if v_a.submitted_at is not null then
    raise exception '막힘: 이미 냈음';
  end if;
  return v_a;
end
$$;

-- 제출 전에 고른 답을 저장한다(새로 고쳐도 고른 답이 남는다). choice는 섞기 전 번호다(2.7.3항).
create or replace function public.qz_save_response(p_attempt_id uuid, p_question_id uuid, p_choice integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.qz_assert_own_open_attempt(p_attempt_id);
  if p_choice is null or p_choice not between 1 and 4 then
    raise exception '막힘: 답은 선택지 번호 1~4 가운데 하나여야 함';
  end if;
  if not exists (select 1 from public.qz_attempt_items
                  where attempt_id = p_attempt_id and question_id = p_question_id) then
    raise exception '막힘: 이 응시에 없는 문항임';
  end if;
  insert into public.qz_responses (attempt_id, question_id, choice)
  values (p_attempt_id, p_question_id, p_choice)
  on conflict (attempt_id, question_id) do update set choice = excluded.choice;
end
$$;

-- 제출(결정 5·9). p_answers = {"문항 id": 섞기 전 선택지 번호, ...}. 고르지 않은 문항은 빼도 된다(틀린 것으로 셈).
-- 제한 시간이 지났다고 거부하지 않는다. 지각이면 접수하고 is_late = true, score = 0(2.2절 5번).
-- 종료 시각(ends_at)은 보지 않는다. 이미 냈으면 「막힘: 이미 냈음」(2.2절 4번).
create or replace function public.qz_submit_attempt(p_attempt_id uuid, p_answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_a public.qz_attempts;
  v_key text;
  v_val jsonb;
  v_late boolean;
  v_score int;
begin
  v_a := public.qz_assert_own_open_attempt(p_attempt_id);

  if p_answers is not null and jsonb_typeof(p_answers) <> 'object' then
    raise exception '막힘: 답안 형식이 틀림';
  end if;
  for v_key, v_val in select key, value from jsonb_each(coalesce(p_answers, '{}'::jsonb)) loop
    if not exists (select 1 from public.qz_attempt_items
                    where attempt_id = p_attempt_id and question_id::text = v_key) then
      raise exception '막힘: 이 응시에 없는 문항임';
    end if;
    if jsonb_typeof(v_val) <> 'number' or v_val::text not in ('1', '2', '3', '4') then
      raise exception '막힘: 답은 선택지 번호 1~4 가운데 하나여야 함';
    end if;
    insert into public.qz_responses (attempt_id, question_id, choice)
    values (p_attempt_id, v_key::uuid, v_val::text::smallint)
    on conflict (attempt_id, question_id) do update set choice = excluded.choice;
  end loop;

  -- 제한 시간 5분은 모든 응시자에게 같다(2.2절 5번). 판정은 서버 시각 now()로만 한다.
  v_late := now() - v_a.started_at > interval '5 minutes';
  if v_late then
    v_score := 0;
  else
    select count(*) into v_score
      from public.qz_responses r
      join public.qz_questions q on q.id = r.question_id
     where r.attempt_id = p_attempt_id and r.choice = q.correct_choice;
  end if;

  update public.qz_attempts
     set submitted_at = now(), is_late = v_late, score = v_score
   where id = p_attempt_id;

  return jsonb_build_object(
    'score', v_score,
    'is_late', v_late,
    'elapsed', floor(extract(epoch from now() - v_a.started_at))::int
  );
end
$$;

-- 화면 이탈 1회 기록(결정 7). 자기 미제출 응시만, 1씩 늘리기만 한다. 늘린 뒤의 횟수를 돌려준다.
create or replace function public.qz_record_leave(p_attempt_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n int;
begin
  perform public.qz_assert_own_open_attempt(p_attempt_id);
  update public.qz_attempts set leave_count = leave_count + 1
   where id = p_attempt_id
  returning leave_count into v_n;
  return v_n;
end
$$;

-- 출제자의 응시 목록(2.2절 8번, 2.6.6항 leave-count). 자기 대회가 아니면 0행이다. 이메일은 넣지 않는다.
create or replace function public.qz_attempt_list(p_contest_id uuid)
returns table (
  attempt_id uuid, display_name text, started_at timestamptz, submitted_at timestamptz,
  is_late boolean, score integer, leave_count integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, p.display_name, a.started_at, a.submitted_at, a.is_late, a.score, a.leave_count
    from public.qz_attempts a
    join public.qz_contests c on c.id = a.contest_id
    join public.qz_profiles p on p.user_id = a.player_id
   where a.contest_id = p_contest_id
     and c.setter_id = (select auth.uid())
   order by a.started_at, a.id
$$;

revoke all on function public.qz_start_attempt(uuid) from public, anon, authenticated;
revoke all on function public.qz_attempt_questions(uuid) from public, anon, authenticated;
revoke all on function public.qz_assert_own_open_attempt(uuid) from public, anon, authenticated;
revoke all on function public.qz_save_response(uuid, uuid, integer) from public, anon, authenticated;
revoke all on function public.qz_submit_attempt(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.qz_record_leave(uuid) from public, anon, authenticated;
revoke all on function public.qz_attempt_list(uuid) from public, anon, authenticated;

grant execute on function public.qz_start_attempt(uuid) to authenticated;
grant execute on function public.qz_attempt_questions(uuid) to authenticated;
grant execute on function public.qz_save_response(uuid, uuid, integer) to authenticated;
grant execute on function public.qz_submit_attempt(uuid, jsonb) to authenticated;
grant execute on function public.qz_record_leave(uuid) to authenticated;
grant execute on function public.qz_attempt_list(uuid) to authenticated;
