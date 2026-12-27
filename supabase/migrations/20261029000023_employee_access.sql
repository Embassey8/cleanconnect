-- Employees: admins limited to the pages the main admin ticks. admin_pages null = not an employee.
-- Also makes the platform settings editable by the main admin only.
alter table public.users add column admin_pages text[];
alter table public.users add constraint users_admin_pages_admin check (admin_pages is null or role = 'admin');

create function public.is_employee() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.users where id = auth.uid() and role = 'admin' and admin_pages is not null);
$$;
create function public.admin_has_page(p_page text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.users where id = auth.uid() and role = 'admin'
                   and (admin_pages is null or p_page = any(admin_pages)));
$$;
revoke all on function public.is_employee() from public, anon;
revoke all on function public.admin_has_page(text) from public, anon;
grant execute on function public.is_employee() to authenticated;
grant execute on function public.admin_has_page(text) to authenticated;

create or replace function public.admin_can(area text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.users
     where id = auth.uid() and role = 'admin'
       and case when admin_pages is not null then admin_pages && (case area
                  when 'operations' then array['approvals','requests','applications','vip']
                  when 'support' then array['support','chat']
                  when 'finance' then array['income','payouts']
                  else array[]::text[] end)
                else admin_role is null or admin_role::text = 'super_admin' or admin_role::text = area end);
$$;

-- Blocks an employee's write unless one of the listed pages is ticked. No pages listed = never.
create function public.guard_employee() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p text;
begin
  if not public.is_employee() then return coalesce(new, old); end if;
  foreach p in array coalesce(tg_argv, array[]::text[]) loop
    if public.admin_has_page(p) then return coalesce(new, old); end if;
  end loop;
  raise exception 'Your account does not have access to do this';
end $$;

create trigger employee_guard before insert or update or delete on public.providers
  for each row execute function public.guard_employee('approvals');
create trigger employee_guard before insert or update or delete on public.verifications
  for each row execute function public.guard_employee('approvals');
create trigger employee_guard before update or delete on public.payouts
  for each row execute function public.guard_employee('payouts');
create trigger employee_guard before insert or update or delete on public.money_settings
  for each row execute function public.guard_employee();
create trigger employee_guard before insert or update or delete on public.carwash_settings
  for each row execute function public.guard_employee();
create trigger employee_guard before insert or update or delete on public.carwash_rates
  for each row execute function public.guard_employee();
create trigger employee_guard_dispute before update of status on public.orders
  for each row when (old.status::text = 'disputed' and new.status is distinct from old.status)
  execute function public.guard_employee('payouts');
create trigger employee_guard before update of status on public.orders
  for each row when (old.status::text <> 'disputed' and new.status is distinct from old.status)
  execute function public.guard_employee('orders', 'requests');

create or replace function public.admin_recent_sign_ins(p_limit int default 30)
returns table (user_id uuid, name text, email text, role public.user_role, last_sign_in_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.admin_has_page('registrations') then raise exception 'admin only'; end if;
  return query
    select u.id, u.name, u.email, u.role, a.last_sign_in_at
      from auth.users a join public.users u on u.id = a.id
     where a.last_sign_in_at is not null
     order by a.last_sign_in_at desc
     limit least(greatest(coalesce(p_limit, 30), 1), 100);
end $$;

-- Signs someone out everywhere after their password is reset or access removed. Server (service role) only.
create function public.admin_end_sessions(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from auth.sessions where user_id = p_user;
end $$;
revoke all on function public.admin_end_sessions(uuid) from public, anon, authenticated;
grant execute on function public.admin_end_sessions(uuid) to service_role;

-- ---------- Editable settings ----------
-- The service fee on laundry and cleaning is now a setting, still snapshotted on each order.
alter table public.money_settings
  add column commission_rate numeric(4,3) not null default 0.15 check (commission_rate >= 0 and commission_rate <= 0.5);

create function public.set_order_commission() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.commission_rate := coalesce((select s.commission_rate from public.money_settings s), new.commission_rate);
  return new;
end $$;
create trigger orders_commission before insert on public.orders
  for each row execute function public.set_order_commission();
