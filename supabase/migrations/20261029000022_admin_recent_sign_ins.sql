-- Read-only list of the most recent sign-ins for admins. The auth schema is not exposed to the app, so this
-- admin-only function returns just the last sign-in time per user. Failed attempts and lockouts are not stored
-- here and stay out of scope.
create function public.admin_recent_sign_ins(p_limit int default 30)
returns table (user_id uuid, name text, email text, role public.user_role, last_sign_in_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.current_role_is('admin') then raise exception 'admin only'; end if;
  return query
    select u.id, u.name, u.email, u.role, a.last_sign_in_at
      from auth.users a join public.users u on u.id = a.id
     where a.last_sign_in_at is not null
     order by a.last_sign_in_at desc
     limit least(greatest(coalesce(p_limit, 30), 1), 100);
end $$;
revoke all on function public.admin_recent_sign_ins(int) from public, anon;
grant execute on function public.admin_recent_sign_ins(int) to authenticated;
