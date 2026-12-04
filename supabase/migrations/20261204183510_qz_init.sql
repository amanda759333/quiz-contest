-- 작성일시: 2026-12-05 03:34 (KST)
-- 공정한 온라인 퀴즈 대회: 테이블, 제약, 인덱스, 권한, RLS, 트리거, 읽기 함수
-- 근거: 공고 2.7.3항(테이블·열 이름), docs/DESIGN.md 3장(추가 테이블·열, 권한, 트리거)

------------------------------------------------------------
-- 1. 테이블
------------------------------------------------------------

-- 2.7.3항: user_id, display_name, role
create table public.qz_profiles (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (length(btrim(display_name)) between 1 and 40),
  role         text not null check (role in ('setter', 'player')),
  created_at   timestamptz not null default now()
);

-- 2.7.3항: id, setter_id, title, starts_at, ends_at
create table public.qz_contests (
  id         uuid primary key default gen_random_uuid(),
  setter_id  uuid not null references public.qz_profiles(user_id),
  title      text not null check (length(btrim(title)) > 0),
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  created_at timestamptz not null default now(),
  constraint qz_contests_length_chk
    check (ends_at - starts_at between interval '6 minutes' and interval '24 hours')
);

-- 추가 테이블: 대회의 자료(2.5절 4번). 출제자만 읽는다(설계 결정 2 4번)
create table public.qz_contest_sources (
  contest_id  uuid primary key references public.qz_contests(id) on delete cascade,
  source_text text not null,
  updated_at  timestamptz not null default now()
);

-- 2.7.3항: id, contest_id, body, choices, correct_choice, approved
create table public.qz_questions (
  id              uuid primary key default gen_random_uuid(),
  contest_id      uuid not null references public.qz_contests(id) on delete cascade,
  body            text not null check (length(btrim(body)) > 0),
  choices         text[] not null check (array_ndims(choices) = 1 and array_length(choices, 1) = 4),
  correct_choice  smallint not null check (correct_choice between 1 and 4),
  approved        boolean not null default false,
  criterion       text,
  evidence        text,
  evidence_source text,
  origin          text not null default 'manual' check (origin in ('manual', 'ai')),
  created_at      timestamptz not null default now()
);

-- 2.7.3항: id, contest_id, player_id, started_at, submitted_at, score
create table public.qz_attempts (
  id           uuid primary key default gen_random_uuid(),
  contest_id   uuid not null references public.qz_contests(id),
  player_id    uuid not null references public.qz_profiles(user_id),
  started_at   timestamptz not null default now(),
  submitted_at timestamptz,
  score        integer check (score is null or score >= 0),
  is_late      boolean,
  leave_count  integer not null default 0 check (leave_count >= 0),
  constraint qz_attempts_once        unique (contest_id, player_id),
  constraint qz_attempts_submit_chk  check (submitted_at is null or submitted_at >= started_at),
  constraint qz_attempts_late_chk    check ((submitted_at is null) = (is_late is null))
);

-- 추가 테이블: 응시마다 섞은 문항·선택지 순서(설계 결정 3)
create table public.qz_attempt_items (
  attempt_id   uuid not null references public.qz_attempts(id) on delete cascade,
  question_id  uuid not null references public.qz_questions(id),
  position     smallint not null check (position between 1 and 20),
  choice_order smallint[] not null
    check (array_length(choice_order, 1) = 4 and choice_order @> '{1,2,3,4}'),
  primary key (attempt_id, question_id),
  unique (attempt_id, position)
);

-- 2.7.3항: attempt_id, question_id, choice
create table public.qz_responses (
  attempt_id  uuid not null,
  question_id uuid not null,
  choice      smallint not null check (choice between 1 and 4),
  primary key (attempt_id, question_id),
  foreign key (attempt_id, question_id)
    references public.qz_attempt_items(attempt_id, question_id) on delete cascade
);

------------------------------------------------------------
-- 2. 인덱스(설계 3.2절)
------------------------------------------------------------
create index qz_contests_starts_at_idx        on public.qz_contests(starts_at);
create index qz_contests_setter_id_idx        on public.qz_contests(setter_id);
create index qz_questions_contest_id_idx      on public.qz_questions(contest_id);
create index qz_attempts_player_id_idx        on public.qz_attempts(player_id);
create index qz_attempt_items_question_id_idx on public.qz_attempt_items(question_id);

------------------------------------------------------------
-- 3. 테이블 권한: qz_ 테이블만 모두 회수한 뒤 SELECT만 골라 준다
------------------------------------------------------------
revoke all on table
  public.qz_profiles, public.qz_contests, public.qz_contest_sources, public.qz_questions,
  public.qz_attempts, public.qz_attempt_items, public.qz_responses
from anon, authenticated;

grant select on public.qz_contests        to anon, authenticated;
grant select on public.qz_profiles        to authenticated;
grant select on public.qz_contest_sources to authenticated;
grant select on public.qz_attempts        to authenticated;
grant select on public.qz_attempt_items   to authenticated;
grant select on public.qz_responses       to authenticated;
-- qz_questions: anon·authenticated 모두 SELECT 없음

------------------------------------------------------------
-- 4. RLS
------------------------------------------------------------
alter table public.qz_profiles        enable row level security;
alter table public.qz_contests        enable row level security;
alter table public.qz_contest_sources enable row level security;
alter table public.qz_questions       enable row level security;
alter table public.qz_attempts        enable row level security;
alter table public.qz_attempt_items   enable row level security;
alter table public.qz_responses       enable row level security;

create policy qz_profiles_select_own on public.qz_profiles
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy qz_contests_select_all on public.qz_contests
  for select to anon, authenticated
  using (true);

create policy qz_contest_sources_select_setter on public.qz_contest_sources
  for select to authenticated
  using (exists (select 1 from public.qz_contests c
                 where c.id = contest_id and c.setter_id = (select auth.uid())));

create policy qz_attempts_select_own_or_setter on public.qz_attempts
  for select to authenticated
  using (player_id = (select auth.uid())
         or exists (select 1 from public.qz_contests c
                    where c.id = contest_id and c.setter_id = (select auth.uid())));

create policy qz_attempt_items_select_own on public.qz_attempt_items
  for select to authenticated
  using (exists (select 1 from public.qz_attempts a
                 where a.id = attempt_id and a.player_id = (select auth.uid())));

create policy qz_responses_select_own_or_setter on public.qz_responses
  for select to authenticated
  using (exists (select 1 from public.qz_attempts a
                 join public.qz_contests c on c.id = a.contest_id
                 where a.id = attempt_id
                   and (a.player_id = (select auth.uid()) or c.setter_id = (select auth.uid()))));

------------------------------------------------------------
-- 5. 정답 공개 시각(2.3절 1번)
------------------------------------------------------------
create function public.qz_reveal_at(p_ends_at timestamptz)
returns timestamptz language sql stable set search_path = ''
as $$ select p_ends_at + interval '5 minutes' $$;

------------------------------------------------------------
-- 6. 트리거(설계 3.5절)
------------------------------------------------------------

create function public.qz_lock_after_start()
returns trigger language plpgsql set search_path = ''
as $$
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
end $$;

create trigger qz_lock_after_start before update on public.qz_contests
  for each row execute function public.qz_lock_after_start();
create trigger qz_lock_after_start before insert or update or delete on public.qz_questions
  for each row execute function public.qz_lock_after_start();
create trigger qz_lock_after_start before insert or update or delete on public.qz_contest_sources
  for each row execute function public.qz_lock_after_start();

create function public.qz_check_approval()
returns trigger language plpgsql set search_path = ''
as $$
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
end $$;

create trigger qz_check_approval before insert or update on public.qz_questions
  for each row execute function public.qz_check_approval();

create function public.qz_lock_submitted()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if exists (select 1 from public.qz_attempts a
             where a.id = case when tg_op = 'DELETE' then old.attempt_id else new.attempt_id end
               and a.submitted_at is not null) then
    raise exception '막힘: 이미 냈음';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;

create trigger qz_lock_submitted before insert or update or delete on public.qz_responses
  for each row execute function public.qz_lock_submitted();

------------------------------------------------------------
-- 7. 읽기 함수
------------------------------------------------------------

create function public.qz_leaderboard(p_contest_id uuid)
returns table (rank bigint, display_name text, score integer, elapsed integer)
language sql stable security definer set search_path = ''
as $$
  select rank() over (order by a.score desc, e.sec asc),
         p.display_name, a.score, e.sec
    from public.qz_attempts a
    join public.qz_profiles p on p.user_id = a.player_id
   cross join lateral (select floor(extract(epoch from a.submitted_at - a.started_at))::int as sec) e
   where a.contest_id = p_contest_id
     and a.submitted_at is not null
     and a.is_late = false
   order by 1, 2
$$;

create function public.qz_setter_questions(p_contest_id uuid)
returns setof public.qz_questions
language sql stable security definer set search_path = ''
as $$
  select q.*
    from public.qz_questions q
    join public.qz_contests c on c.id = q.contest_id
   where q.contest_id = p_contest_id
     and c.setter_id = (select auth.uid())
   order by q.created_at
$$;

------------------------------------------------------------
-- 8. 함수 실행 권한
------------------------------------------------------------
revoke all on function public.qz_reveal_at(timestamptz)   from public, anon, authenticated;
revoke all on function public.qz_lock_after_start()       from public, anon, authenticated;
revoke all on function public.qz_check_approval()         from public, anon, authenticated;
revoke all on function public.qz_lock_submitted()         from public, anon, authenticated;
revoke all on function public.qz_leaderboard(uuid)        from public, anon, authenticated;
revoke all on function public.qz_setter_questions(uuid)   from public, anon, authenticated;

grant execute on function public.qz_leaderboard(uuid)      to anon, authenticated;
grant execute on function public.qz_setter_questions(uuid) to authenticated;
