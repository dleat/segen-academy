-- "Deactivate": Dleat can lock a student's videos (for example when they did
-- not pay) without deleting anything. Reactivate turns access back on.

alter table public.purchases
  add column if not exists deactivated boolean not null default false;

-- Same as before, but a deactivated purchase gives no access.
create or replace function public.course_access(p_course_id text)
returns table (purchase_id uuid, starts_at timestamptz, ends_at timestamptz, unlocked_day integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    p.starts_at,
    p.ends_at,
    case
      when p.unlock_all then 100000
      else (public.academy_today() - (p.starts_at at time zone 'Africa/Addis_Ababa')::date + 1)::integer
    end
  from public.purchases p
  join public.offer_courses oc on oc.offer_id = p.offer_id
  where p.user_id = auth.uid()
    and oc.course_id = p_course_id
    and p.status = 'approved'
    and not p.deactivated
    and p.starts_at <= now()
    and p.ends_at > now()
  order by p.unlock_all desc, p.starts_at desc
  limit 1;
$$;

-- Turn a student's access off or back on for one approved purchase.
create or replace function public.set_deactivated(p_purchase_id uuid, p_deactivated boolean)
returns public.purchases
language plpgsql
security definer
set search_path = ''
as $$
declare
  result public.purchases;
begin
  if not public.is_admin() then
    raise exception 'Only an admin can deactivate students';
  end if;

  update public.purchases
  set deactivated = coalesce(p_deactivated, false)
  where id = p_purchase_id and status = 'approved'
  returning * into result;

  if result.id is null then
    raise exception 'Approved payment not found';
  end if;
  return result;
end;
$$;

revoke execute on function public.set_deactivated(uuid, boolean) from public, anon;
grant execute on function public.set_deactivated(uuid, boolean) to authenticated;
