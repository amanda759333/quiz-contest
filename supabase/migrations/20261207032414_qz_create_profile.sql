-- 작성일시: 2026-12-07 12:24 (KST)
-- 첫 로그인 뒤 역할 선택(공고 2.1절, DESIGN 결정 8·3.4절)
-- 프로필이 없을 때만 만든다. qz_profiles에는 UPDATE 권한도 UPDATE 함수도 없으므로 역할은 한 번 정하면 바뀌지 않는다.

create function public.qz_create_profile(p_role text, p_display_name text)
returns void
language plpgsql security definer set search_path = ''
as $$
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
end $$;

revoke all on function public.qz_create_profile(text, text) from public, anon, authenticated;
grant execute on function public.qz_create_profile(text, text) to authenticated;
