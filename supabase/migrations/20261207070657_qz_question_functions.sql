-- 작성일시: 2026-12-07 16:06 (KST)
-- 자료 저장, 문항 넣기·고치기, 승인 함수(공고 2.2절 1번·2번·3번, 2.5절 3번, 2.6.4항, 2.6.5항, DESIGN 결정 8·11).
-- - 쓰기는 모두 SECURITY DEFINER 함수로만 한다. 표에는 쓰기 권한을 주지 않는다(DESIGN 결정 1, 공고 2.4절).
-- - 그 대회의 출제자만, 시작 시각 전에만 된다(서버 시각 now()). 트리거 qz_lock_after_start가 한 번 더 막는다.
-- - 승인 4조건은 트리거 qz_check_approval이 검사한다(qz_init에 있음). 승인 함수는 approved만 true로 바꾼다.
-- - 함수는 correct_choice를 돌려주지 않는다. 출제자가 문항을 읽는 길은 qz_setter_questions 하나다(공고 2.3절 1번).

-- 공통 검사: 로그인한 출제자이고, 자기 대회이고, 시작 전인가. 클라이언트가 직접 부를 수 없다.
create function public.qz_assert_own_open_contest(p_contest_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

-- 자료 저장(source-save). 문항이 없어도 저장한다. 대회당 1행이며 다시 저장하면 덮어쓴다(DESIGN 결정 11).
create function public.qz_save_source(p_contest_id uuid, p_source_text text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

-- 문항 넣기(question-save, 고칠 문항이 없을 때). 언제나 초안(approved = false)으로 들어간다.
create function public.qz_add_question(
  p_contest_id uuid,
  p_body text,
  p_choices text[],
  p_correct_choice integer,
  p_criterion text,
  p_evidence text,
  p_evidence_source text,
  p_origin text default 'manual'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

-- 문항 고치기(question-save, 고칠 문항이 있을 때). 내용이 바뀌면 트리거가 초안으로 되돌린다.
create function public.qz_update_question(
  p_question_id uuid,
  p_body text,
  p_choices text[],
  p_correct_choice integer,
  p_criterion text,
  p_evidence text,
  p_evidence_source text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

-- 초안 승인(question-approve). 4조건 검사는 트리거 qz_check_approval이 한다.
create function public.qz_approve_question(p_question_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

revoke all on function public.qz_assert_own_open_contest(uuid) from public, anon, authenticated;
revoke all on function public.qz_save_source(uuid, text) from public, anon, authenticated;
revoke all on function public.qz_add_question(uuid, text, text[], integer, text, text, text, text) from public, anon, authenticated;
revoke all on function public.qz_update_question(uuid, text, text[], integer, text, text, text) from public, anon, authenticated;
revoke all on function public.qz_approve_question(uuid) from public, anon, authenticated;

grant execute on function public.qz_save_source(uuid, text) to authenticated;
grant execute on function public.qz_add_question(uuid, text, text[], integer, text, text, text, text) to authenticated;
grant execute on function public.qz_update_question(uuid, text, text[], integer, text, text, text) to authenticated;
grant execute on function public.qz_approve_question(uuid) to authenticated;
