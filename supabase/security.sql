-- Optional signed-in device history. No client-supplied user or session IDs.
begin;
create or replace function public.my_studio_sessions()
returns table(here boolean, device text, started timestamptz)
language sql stable security definer set search_path = ''
as $$
 select s.id::text = (auth.jwt()->>'session_id'),
 case when s.user_agent ilike '%Android%' then 'Android'
      when s.user_agent ~* 'iPhone|iPad' then 'iPhone or iPad'
      when s.user_agent ilike '%Windows%' then 'Windows'
      when s.user_agent ilike '%Macintosh%' then 'Mac'
      when s.user_agent ilike '%Linux%' then 'Linux'
      else 'Browser' end,
 s.created_at
 from auth.sessions s
 where s.user_id=auth.uid() and (s.not_after is null or s.not_after>now())
 and exists(select 1 from auth.sessions current_s where current_s.user_id=auth.uid() and current_s.id::text=auth.jwt()->>'session_id')
 and (auth.jwt()->>'aal'='aal2' or not exists(select 1 from auth.mfa_factors f where f.user_id=auth.uid() and f.status='verified'))
 order by 1 desc,3 desc limit 50;
$$;
revoke all on function public.my_studio_sessions() from public, anon;
grant execute on function public.my_studio_sessions() to authenticated;
commit;
