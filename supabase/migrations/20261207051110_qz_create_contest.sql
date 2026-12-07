-- 작성일시: 2026-12-07 14:10 (KST)
-- 대회 개최 함수(공고 2.2절 1번·3번, DESIGN 결정 1·5, 함수 표 qz_create_contest).
-- - 출제자만 만든다. setter_id는 매개변수로 받지 않고 auth.uid()로 채운다(자기 대회만).
-- - 시작 시각은 DB의 now()보다 뒤여야 한다(서버 시각 기준, 2.2절 5번). 위쪽 한계는 두지 않는다.
-- - 대회 길이 6분~24시간은 여기서 먼저 검사해 「막힘」 안내를 주고, 표의 CHECK 제약(qz_contests_length_chk)이 한 번 더 막는다.
-- - 시각은 timestamptz로 받는다. 한국 시각 해석(+09:00)은 앱 서버가 문자열에 붙여서 넘긴다(2.6.10항).

create function public.qz_create_contest(p_title text, p_starts_at timestamptz, p_ends_at timestamptz)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

revoke all on function public.qz_create_contest(text, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.qz_create_contest(text, timestamptz, timestamptz) to authenticated;
