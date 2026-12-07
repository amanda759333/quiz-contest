-- 작성일시: 2026-12-05 03:39 (KST)
-- 2026-12-05 내보냄. 마감 전에 다시 내보내 갱신할 것
-- 2026-12-07 다시 내보냄(qz_create_profile 함수 추가 반영)
-- 2026-12-07 다시 내보냄(qz_create_contest 함수 추가 반영)
-- 2026-12-07 다시 내보냄(자료·문항·승인 함수 5개 추가 반영)
-- 2026-12-07 다시 내보냄(응시·제출 함수 7개 추가 반영)
-- 2026-12-07 다시 내보냄(내 답안 함수 qz_my_answers 추가 반영)
--
-- 공고 2.7.2항: 현재 테이블, 제약, 정책을 Supabase MCP(execute_sql)로 실제 DB에서 조회해 내보낸 것이다.
-- 프로젝트: rxgvvyqnjjlfvzufwose, 스키마: public, 대상: 이름이 qz_로 시작하는 테이블만(tf_ 테이블은 넣지 않음)
-- 조회에 쓴 카탈로그: pg_attribute, pg_attrdef, pg_constraint(pg_get_constraintdef), pg_indexes,
--   pg_class.relrowsecurity, information_schema.role_table_grants, pg_policies,
--   pg_proc(pg_get_functiondef, has_function_privilege), pg_trigger(pg_get_triggerdef)
-- 조회 시점의 개수: qz_ 테이블 7개, qz_ 정책 6개, qz_ 함수 21개

------------------------------------------------------------
-- 1. 테이블과 제약
------------------------------------------------------------

create table public.qz_profiles (
  user_id uuid not null,
  display_name text not null,
  role text not null,
  created_at timestamp with time zone not null default now(),
  constraint qz_profiles_pkey PRIMARY KEY (user_id),
  constraint qz_profiles_display_name_check CHECK (((length(btrim(display_name)) >= 1) AND (length(btrim(display_name)) <= 40))),
  constraint qz_profiles_role_check CHECK ((role = ANY (ARRAY['setter'::text, 'player'::text]))),
  constraint qz_profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

create table public.qz_contests (
  id uuid not null default gen_random_uuid(),
  setter_id uuid not null,
  title text not null,
  starts_at timestamp with time zone not null,
  ends_at timestamp with time zone not null,
  created_at timestamp with time zone not null default now(),
  constraint qz_contests_pkey PRIMARY KEY (id),
  constraint qz_contests_length_chk CHECK ((((ends_at - starts_at) >= '00:06:00'::interval) AND ((ends_at - starts_at) <= '24:00:00'::interval))),
  constraint qz_contests_title_check CHECK ((length(btrim(title)) > 0)),
  constraint qz_contests_setter_id_fkey FOREIGN KEY (setter_id) REFERENCES qz_profiles(user_id)
);

create table public.qz_contest_sources (
  contest_id uuid not null,
  source_text text not null,
  updated_at timestamp with time zone not null default now(),
  constraint qz_contest_sources_pkey PRIMARY KEY (contest_id),
  constraint qz_contest_sources_contest_id_fkey FOREIGN KEY (contest_id) REFERENCES qz_contests(id) ON DELETE CASCADE
);

create table public.qz_questions (
  id uuid not null default gen_random_uuid(),
  contest_id uuid not null,
  body text not null,
  choices text[] not null,
  correct_choice smallint not null,
  approved boolean not null default false,
  criterion text,
  evidence text,
  evidence_source text,
  origin text not null default 'manual'::text,
  created_at timestamp with time zone not null default now(),
  constraint qz_questions_pkey PRIMARY KEY (id),
  constraint qz_questions_body_check CHECK ((length(btrim(body)) > 0)),
  constraint qz_questions_choices_check CHECK (((array_ndims(choices) = 1) AND (array_length(choices, 1) = 4))),
  constraint qz_questions_correct_choice_check CHECK (((correct_choice >= 1) AND (correct_choice <= 4))),
  constraint qz_questions_origin_check CHECK ((origin = ANY (ARRAY['manual'::text, 'ai'::text]))),
  constraint qz_questions_contest_id_fkey FOREIGN KEY (contest_id) REFERENCES qz_contests(id) ON DELETE CASCADE
);

create table public.qz_attempts (
  id uuid not null default gen_random_uuid(),
  contest_id uuid not null,
  player_id uuid not null,
  started_at timestamp with time zone not null default now(),
  submitted_at timestamp with time zone,
  score integer,
  is_late boolean,
  leave_count integer not null default 0,
  constraint qz_attempts_pkey PRIMARY KEY (id),
  constraint qz_attempts_once UNIQUE (contest_id, player_id),
  constraint qz_attempts_late_chk CHECK (((submitted_at IS NULL) = (is_late IS NULL))),
  constraint qz_attempts_leave_count_check CHECK ((leave_count >= 0)),
  constraint qz_attempts_score_check CHECK (((score IS NULL) OR (score >= 0))),
  constraint qz_attempts_submit_chk CHECK (((submitted_at IS NULL) OR (submitted_at >= started_at))),
  constraint qz_attempts_contest_id_fkey FOREIGN KEY (contest_id) REFERENCES qz_contests(id),
  constraint qz_attempts_player_id_fkey FOREIGN KEY (player_id) REFERENCES qz_profiles(user_id)
);

create table public.qz_attempt_items (
  attempt_id uuid not null,
  question_id uuid not null,
  "position" smallint not null,
  choice_order smallint[] not null,
  constraint qz_attempt_items_pkey PRIMARY KEY (attempt_id, question_id),
  constraint qz_attempt_items_attempt_id_position_key UNIQUE (attempt_id, "position"),
  constraint qz_attempt_items_choice_order_check CHECK (((array_length(choice_order, 1) = 4) AND (choice_order @> '{1,2,3,4}'::smallint[]))),
  constraint qz_attempt_items_position_check CHECK ((("position" >= 1) AND ("position" <= 20))),
  constraint qz_attempt_items_attempt_id_fkey FOREIGN KEY (attempt_id) REFERENCES qz_attempts(id) ON DELETE CASCADE,
  constraint qz_attempt_items_question_id_fkey FOREIGN KEY (question_id) REFERENCES qz_questions(id)
);

create table public.qz_responses (
  attempt_id uuid not null,
  question_id uuid not null,
  choice smallint not null,
  constraint qz_responses_pkey PRIMARY KEY (attempt_id, question_id),
  constraint qz_responses_choice_check CHECK (((choice >= 1) AND (choice <= 4))),
  constraint qz_responses_attempt_id_question_id_fkey FOREIGN KEY (attempt_id, question_id) REFERENCES qz_attempt_items(attempt_id, question_id) ON DELETE CASCADE
);

------------------------------------------------------------
-- 2. 인덱스(제약이 만든 인덱스는 뺌)
------------------------------------------------------------

CREATE INDEX qz_attempt_items_question_id_idx ON public.qz_attempt_items USING btree (question_id);
CREATE INDEX qz_attempts_player_id_idx ON public.qz_attempts USING btree (player_id);
CREATE INDEX qz_contests_setter_id_idx ON public.qz_contests USING btree (setter_id);
CREATE INDEX qz_contests_starts_at_idx ON public.qz_contests USING btree (starts_at);
CREATE INDEX qz_questions_contest_id_idx ON public.qz_questions USING btree (contest_id);

------------------------------------------------------------
-- 3. 테이블 권한(anon, authenticated에 실제로 있는 것만)
--    qz_questions: anon·authenticated 권한 없음(조회 결과에 행이 없음)
------------------------------------------------------------

grant SELECT on public.qz_profiles to authenticated;
grant SELECT on public.qz_contests to anon;
grant SELECT on public.qz_contests to authenticated;
grant SELECT on public.qz_contest_sources to authenticated;
grant SELECT on public.qz_attempts to authenticated;
grant SELECT on public.qz_attempt_items to authenticated;
grant SELECT on public.qz_responses to authenticated;

------------------------------------------------------------
-- 4. RLS(relrowsecurity = true인 테이블)
------------------------------------------------------------

alter table public.qz_profiles enable row level security;
alter table public.qz_contests enable row level security;
alter table public.qz_contest_sources enable row level security;
alter table public.qz_questions enable row level security;
alter table public.qz_attempts enable row level security;
alter table public.qz_attempt_items enable row level security;
alter table public.qz_responses enable row level security;

------------------------------------------------------------
-- 5. 정책(pg_policies). qz_questions에는 정책이 없음
------------------------------------------------------------

create policy qz_profiles_select_own on public.qz_profiles
  as permissive for select to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));

create policy qz_contests_select_all on public.qz_contests
  as permissive for select to anon, authenticated
  using (true);

create policy qz_contest_sources_select_setter on public.qz_contest_sources
  as permissive for select to authenticated
  using ((EXISTS ( SELECT 1
   FROM qz_contests c
  WHERE ((c.id = qz_contest_sources.contest_id) AND (c.setter_id = ( SELECT auth.uid() AS uid))))));

create policy qz_attempts_select_own_or_setter on public.qz_attempts
  as permissive for select to authenticated
  using (((player_id = ( SELECT auth.uid() AS uid)) OR (EXISTS ( SELECT 1
   FROM qz_contests c
  WHERE ((c.id = qz_attempts.contest_id) AND (c.setter_id = ( SELECT auth.uid() AS uid)))))));

create policy qz_attempt_items_select_own on public.qz_attempt_items
  as permissive for select to authenticated
  using ((EXISTS ( SELECT 1
   FROM qz_attempts a
  WHERE ((a.id = qz_attempt_items.attempt_id) AND (a.player_id = ( SELECT auth.uid() AS uid))))));

create policy qz_responses_select_own_or_setter on public.qz_responses
  as permissive for select to authenticated
  using ((EXISTS ( SELECT 1
   FROM (qz_attempts a
     JOIN qz_contests c ON ((c.id = a.contest_id)))
  WHERE ((a.id = qz_responses.attempt_id) AND ((a.player_id = ( SELECT auth.uid() AS uid)) OR (c.setter_id = ( SELECT auth.uid() AS uid)))))));

------------------------------------------------------------
-- 6. 함수(pg_get_functiondef)
------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.qz_add_question(p_contest_id uuid, p_body text, p_choices text[], p_correct_choice integer, p_criterion text, p_evidence text, p_evidence_source text, p_origin text DEFAULT 'manual'::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_id uuid;
begin
  perform public.qz_assert_own_open_contest(p_contest_id);
  if coalesce(btrim(p_body), '') = '' then
    raise exception '막힘: 본문을 적어야 함';
  end if;
  if p_choices is null or array_ndims(p_choices) <> 1 or array_length(p_choices, 1) <> 4 then
    raise exception '막힘: 선택지는 4개여야 함';
  end if;
  if p_correct_choice is null or p_correct_choice not between 1 and 4 then
    raise exception '막힘: 정답은 선택지 번호 1~4 가운데 하나여야 함';
  end if;
  if p_origin is null or p_origin not in ('manual', 'ai') then
    raise exception '막힘: 문항의 출처 구분이 틀림';
  end if;

  insert into public.qz_questions
    (contest_id, body, choices, correct_choice, criterion, evidence, evidence_source, origin, approved)
  values (
    p_contest_id,
    btrim(p_body),
    array(select coalesce(btrim(c), '') from unnest(p_choices) with ordinality as u(c, o) order by o),
    p_correct_choice,
    nullif(btrim(p_criterion), ''),
    nullif(btrim(p_evidence), ''),
    nullif(btrim(p_evidence_source), ''),
    p_origin,
    false
  )
  returning id into v_id;
  return v_id;
end
$function$
;
CREATE OR REPLACE FUNCTION public.qz_approve_question(p_question_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_contest uuid;
  v_approved boolean;
begin
  select contest_id, approved into v_contest, v_approved from public.qz_questions where id = p_question_id;
  if not found then
    raise exception '막힘: 문항이 없음';
  end if;
  perform public.qz_assert_own_open_contest(v_contest);
  if v_approved then
    raise exception '막힘: 이미 승인한 문항임';
  end if;
  update public.qz_questions set approved = true where id = p_question_id;
end
$function$
;
CREATE OR REPLACE FUNCTION public.qz_assert_own_open_attempt(p_attempt_id uuid)
 RETURNS qz_attempts
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;
CREATE OR REPLACE FUNCTION public.qz_assert_own_open_contest(p_contest_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := (select auth.uid());
  v_setter uuid;
  v_starts timestamptz;
begin
  if v_uid is null then
    raise exception '막힘: 로그인해야 함';
  end if;
  if not exists (select 1 from public.qz_profiles where user_id = v_uid and role = 'setter') then
    raise exception '막힘: 출제자만 할 수 있음';
  end if;
  select setter_id, starts_at into v_setter, v_starts from public.qz_contests where id = p_contest_id;
  if not found then
    raise exception '막힘: 대회가 없음';
  end if;
  if v_setter <> v_uid then
    raise exception '막힘: 자기가 만든 대회만 다룰 수 있음';
  end if;
  if v_starts <= now() then
    raise exception '막힘: 시작한 대회의 문항·자료는 고칠 수 없음';
  end if;
end
$function$
;
CREATE OR REPLACE FUNCTION public.qz_attempt_list(p_contest_id uuid)
 RETURNS TABLE(attempt_id uuid, display_name text, started_at timestamp with time zone, submitted_at timestamp with time zone, is_late boolean, score integer, leave_count integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select a.id, p.display_name, a.started_at, a.submitted_at, a.is_late, a.score, a.leave_count
    from public.qz_attempts a
    join public.qz_contests c on c.id = a.contest_id
    join public.qz_profiles p on p.user_id = a.player_id
   where a.contest_id = p_contest_id
     and c.setter_id = (select auth.uid())
   order by a.started_at, a.id
$function$
;
CREATE OR REPLACE FUNCTION public.qz_attempt_questions(p_attempt_id uuid)
 RETURNS TABLE("position" smallint, question_id uuid, body text, choices jsonb, chosen smallint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;
CREATE OR REPLACE FUNCTION public.qz_check_approval()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_src text;
begin
  if tg_op = 'INSERT' then
    new.approved := false;
    return new;
  end if;

  if (new.body, new.choices, new.correct_choice, new.criterion, new.evidence, new.evidence_source)
     is distinct from
     (old.body, old.choices, old.correct_choice, old.criterion, old.evidence, old.evidence_source) then
    new.approved := false;
  end if;

  if new.approved and not old.approved then
    if (new.body || ' ' || array_to_string(new.choices, ' ')) ~ '(가장|최초|최고|제일|최대|최소)'
       and coalesce(btrim(new.criterion), '') = '' then
      raise exception '막힘: 최상급 표현이 있으면 판단 기준을 적어야 함';
    end if;
    select source_text into v_src from public.qz_contest_sources where contest_id = new.contest_id;
    if coalesce(btrim(new.evidence), '') = '' or v_src is null
       or strpos(replace(v_src, E'\r\n', E'\n'), replace(new.evidence, E'\r\n', E'\n')) = 0 then
      raise exception '막힘: 근거 문장이 자료에 없음';
    end if;
    if coalesce(btrim(new.evidence_source), '') = '' then
      raise exception '막힘: 근거의 출처를 채워야 함';
    end if;
    if (select count(distinct btrim(c)) from unnest(new.choices) as c
         where coalesce(btrim(c), '') <> '') <> 4 then
      raise exception '막힘: 선택지 4개는 서로 달라야 함';
    end if;
  end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION public.qz_create_contest(p_title text, p_starts_at timestamp with time zone, p_ends_at timestamp with time zone)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := (select auth.uid());
  v_role text;
  v_id uuid;
begin
  if v_uid is null then
    raise exception '막힘: 로그인해야 함';
  end if;

  select role into v_role from public.qz_profiles where user_id = v_uid;
  if v_role is distinct from 'setter' then
    raise exception '막힘: 출제자만 대회를 개최할 수 있음';
  end if;

  if length(btrim(coalesce(p_title, ''))) = 0 then
    raise exception '막힘: 대회 이름을 적어야 함';
  end if;

  if p_starts_at is null or p_ends_at is null then
    raise exception '막힘: 시작 시각과 종료 시각을 모두 정해야 함';
  end if;

  if p_starts_at <= now() then
    raise exception '막힘: 시작 시각은 지금 이후여야 함';
  end if;

  if p_ends_at - p_starts_at < interval '6 minutes'
     or p_ends_at - p_starts_at > interval '24 hours' then
    raise exception '막힘: 대회 길이는 6분 이상 24시간 이하여야 함';
  end if;

  insert into public.qz_contests (setter_id, title, starts_at, ends_at)
  values (v_uid, btrim(p_title), p_starts_at, p_ends_at)
  returning id into v_id;

  return v_id;
end
$function$
;
CREATE OR REPLACE FUNCTION public.qz_create_profile(p_role text, p_display_name text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception '막힘: 로그인해야 함';
  end if;
  if p_role is null or p_role not in ('setter', 'player') then
    raise exception '막힘: 역할은 출제자(setter)나 응시자(player)여야 함';
  end if;
  if length(btrim(coalesce(p_display_name, ''))) not between 1 and 40 then
    raise exception '막힘: 표시 이름은 1~40자여야 함';
  end if;

  insert into public.qz_profiles (user_id, display_name, role)
  values (v_uid, btrim(p_display_name), p_role)
  on conflict (user_id) do nothing;

  if not found then
    raise exception '막힘: 역할은 이미 정했으므로 바꿀 수 없음';
  end if;
end $function$
;
CREATE OR REPLACE FUNCTION public.qz_leaderboard(p_contest_id uuid)
 RETURNS TABLE(rank bigint, display_name text, score integer, elapsed integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select rank() over (order by a.score desc, e.sec asc),
         p.display_name, a.score, e.sec
    from public.qz_attempts a
    join public.qz_profiles p on p.user_id = a.player_id
   cross join lateral (select floor(extract(epoch from a.submitted_at - a.started_at))::int as sec) e
   where a.contest_id = p_contest_id
     and a.submitted_at is not null
     and a.is_late = false
   order by 1, 2
$function$
;
CREATE OR REPLACE FUNCTION public.qz_lock_after_start()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_starts timestamptz;
begin
  if tg_table_name = 'qz_contests' then
    if (new.starts_at, new.ends_at) is distinct from (old.starts_at, old.ends_at)
       and old.starts_at <= now() then
      raise exception '막힘: 시작한 대회의 시각은 고칠 수 없음';
    end if;
    return new;
  end if;

  select starts_at into v_starts from public.qz_contests
   where id = case when tg_op = 'DELETE' then old.contest_id else new.contest_id end;
  if v_starts <= now() then
    raise exception '막힘: 시작한 대회의 문항·자료는 고칠 수 없음';
  end if;
  if tg_op = 'UPDATE' and new.contest_id is distinct from old.contest_id then
    select starts_at into v_starts from public.qz_contests where id = old.contest_id;
    if v_starts <= now() then
      raise exception '막힘: 시작한 대회의 문항·자료는 고칠 수 없음';
    end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $function$
;
CREATE OR REPLACE FUNCTION public.qz_lock_submitted()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if exists (select 1 from public.qz_attempts a
             where a.id = case when tg_op = 'DELETE' then old.attempt_id else new.attempt_id end
               and a.submitted_at is not null) then
    raise exception '막힘: 이미 냈음';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $function$
;
CREATE OR REPLACE FUNCTION public.qz_my_answers(p_contest_id uuid)
 RETURNS TABLE("position" smallint, body text, my_choice smallint, my_choice_text text, correct_choice smallint, correct_choice_text text, revealed boolean, reveal_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;
CREATE OR REPLACE FUNCTION public.qz_record_leave(p_attempt_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_n int;
begin
  perform public.qz_assert_own_open_attempt(p_attempt_id);
  update public.qz_attempts set leave_count = leave_count + 1
   where id = p_attempt_id
  returning leave_count into v_n;
  return v_n;
end
$function$
;
CREATE OR REPLACE FUNCTION public.qz_reveal_at(p_ends_at timestamp with time zone)
 RETURNS timestamp with time zone
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$ select p_ends_at + interval '5 minutes' $function$
;
CREATE OR REPLACE FUNCTION public.qz_save_response(p_attempt_id uuid, p_question_id uuid, p_choice integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;
CREATE OR REPLACE FUNCTION public.qz_save_source(p_contest_id uuid, p_source_text text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform public.qz_assert_own_open_contest(p_contest_id);
  if coalesce(btrim(p_source_text), '') = '' then
    raise exception '막힘: 자료를 적어야 함';
  end if;
  insert into public.qz_contest_sources (contest_id, source_text)
  values (p_contest_id, p_source_text)
  on conflict (contest_id) do update
    set source_text = excluded.source_text, updated_at = now();
end
$function$
;
CREATE OR REPLACE FUNCTION public.qz_setter_questions(p_contest_id uuid)
 RETURNS SETOF qz_questions
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select q.*
    from public.qz_questions q
    join public.qz_contests c on c.id = q.contest_id
   where q.contest_id = p_contest_id
     and c.setter_id = (select auth.uid())
   order by q.created_at
$function$
;
CREATE OR REPLACE FUNCTION public.qz_start_attempt(p_contest_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;
CREATE OR REPLACE FUNCTION public.qz_submit_attempt(p_attempt_id uuid, p_answers jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;
CREATE OR REPLACE FUNCTION public.qz_update_question(p_question_id uuid, p_body text, p_choices text[], p_correct_choice integer, p_criterion text, p_evidence text, p_evidence_source text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_contest uuid;
begin
  select contest_id into v_contest from public.qz_questions where id = p_question_id;
  if not found then
    raise exception '막힘: 문항이 없음';
  end if;
  perform public.qz_assert_own_open_contest(v_contest);
  if coalesce(btrim(p_body), '') = '' then
    raise exception '막힘: 본문을 적어야 함';
  end if;
  if p_choices is null or array_ndims(p_choices) <> 1 or array_length(p_choices, 1) <> 4 then
    raise exception '막힘: 선택지는 4개여야 함';
  end if;
  if p_correct_choice is null or p_correct_choice not between 1 and 4 then
    raise exception '막힘: 정답은 선택지 번호 1~4 가운데 하나여야 함';
  end if;

  update public.qz_questions
     set body = btrim(p_body),
         choices = array(select coalesce(btrim(c), '') from unnest(p_choices) with ordinality as u(c, o) order by o),
         correct_choice = p_correct_choice,
         criterion = nullif(btrim(p_criterion), ''),
         evidence = nullif(btrim(p_evidence), ''),
         evidence_source = nullif(btrim(p_evidence_source), '')
   where id = p_question_id;
end
$function$
;

-- 함수 실행 권한(has_function_privilege 조회 결과, t = 실행 가능)
-- qz_add_question(uuid,text,text[],integer,text,text,text,text): anon=f, authenticated=t
-- qz_approve_question(uuid): anon=f, authenticated=t
-- qz_assert_own_open_attempt(uuid): anon=f, authenticated=f
-- qz_assert_own_open_contest(uuid): anon=f, authenticated=f
-- qz_attempt_list(uuid): anon=f, authenticated=t
-- qz_attempt_questions(uuid): anon=f, authenticated=t
-- qz_check_approval(): anon=f, authenticated=f
-- qz_create_contest(text,timestamp with time zone,timestamp with time zone): anon=f, authenticated=t
-- qz_create_profile(text,text): anon=f, authenticated=t
-- qz_leaderboard(uuid): anon=t, authenticated=t
-- qz_lock_after_start(): anon=f, authenticated=f
-- qz_lock_submitted(): anon=f, authenticated=f
-- qz_my_answers(uuid): anon=f, authenticated=t
-- qz_record_leave(uuid): anon=f, authenticated=t
-- qz_reveal_at(timestamp with time zone): anon=f, authenticated=f
-- qz_save_response(uuid,uuid,integer): anon=f, authenticated=t
-- qz_save_source(uuid,text): anon=f, authenticated=t
-- qz_setter_questions(uuid): anon=f, authenticated=t
-- qz_start_attempt(uuid): anon=f, authenticated=t
-- qz_submit_attempt(uuid,jsonb): anon=f, authenticated=t
-- qz_update_question(uuid,text,text[],integer,text,text,text): anon=f, authenticated=t

------------------------------------------------------------
-- 7. 트리거(pg_get_triggerdef)
------------------------------------------------------------

CREATE TRIGGER qz_lock_after_start BEFORE INSERT OR DELETE OR UPDATE ON public.qz_contest_sources FOR EACH ROW EXECUTE FUNCTION qz_lock_after_start();
CREATE TRIGGER qz_lock_after_start BEFORE UPDATE ON public.qz_contests FOR EACH ROW EXECUTE FUNCTION qz_lock_after_start();
CREATE TRIGGER qz_check_approval BEFORE INSERT OR UPDATE ON public.qz_questions FOR EACH ROW EXECUTE FUNCTION qz_check_approval();
CREATE TRIGGER qz_lock_after_start BEFORE INSERT OR DELETE OR UPDATE ON public.qz_questions FOR EACH ROW EXECUTE FUNCTION qz_lock_after_start();
CREATE TRIGGER qz_lock_submitted BEFORE INSERT OR DELETE OR UPDATE ON public.qz_responses FOR EACH ROW EXECUTE FUNCTION qz_lock_submitted();
