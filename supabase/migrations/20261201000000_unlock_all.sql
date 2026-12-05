-- "Unlock all videos": Dleat can open every lesson of a purchase at once,
-- instead of one lesson per day. Everyone else keeps the daily drip.

alter table public.purchases
  add column if not exists unlock_all boolean not null default false;

-- Same as before, but a purchase with unlock_all opens every lesson today.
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
    and p.starts_at <= now()
    and p.ends_at > now()
  order by p.unlock_all desc, p.starts_at desc
  limit 1;
$$;

-- Turn "unlock all videos" on or off for one approved purchase.
create or replace function public.set_unlock_all(p_purchase_id uuid, p_unlock boolean)
returns public.purchases
language plpgsql
security definer
set search_path = ''
as $$
declare
  result public.purchases;
begin
  if not public.is_admin() then
    raise exception 'Only an admin can unlock videos';
  end if;

  update public.purchases
  set unlock_all = coalesce(p_unlock, false)
  where id = p_purchase_id and status = 'approved'
  returning * into result;

  if result.id is null then
    raise exception 'Approved payment not found';
  end if;
  return result;
end;
$$;

revoke execute on function public.set_unlock_all(uuid, boolean) from public, anon;
grant execute on function public.set_unlock_all(uuid, boolean) to authenticated;
