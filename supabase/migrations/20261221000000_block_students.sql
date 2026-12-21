-- "Block student": Dleat can block a student who has not paid. A blocked
-- student sees only a "your account is paused" page and no video opens for
-- them. Nothing is deleted. When Dleat unblocks them, their days and their
-- daily lesson count carry on from where they were when they were blocked,
-- because the blocked time is added back to every running course.
--
-- Run this whole file once in the Supabase SQL Editor. It is safe to run
-- again.

alter table public.profiles
  add column if not exists blocked boolean not null default false,
  add column if not exists blocked_at timestamptz;

-- Students can only edit full_name, phone, country and language on their own
-- profile (see the first migration), so they cannot unblock themselves.

-- The older per-payment "deactivate" switch (an SQL file run by hand for one
-- student) becomes a block on the whole student, so there is only one switch.
alter table public.purchases
  add column if not exists deactivated boolean not null default false;

update public.profiles pr
set blocked = true,
    blocked_at = coalesce(pr.blocked_at, now())
where not pr.blocked
  and exists (
    select 1 from public.purchases p
    where p.user_id = pr.id and p.status = 'approved' and p.deactivated
  );

update public.purchases set deactivated = false where deactivated;

-- Same as before (with "unlock all videos"), but a blocked student gets no
-- access to any course.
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
  join public.profiles pr on pr.id = p.user_id
  where p.user_id = auth.uid()
    and oc.course_id = p_course_id
    and p.status = 'approved'
    and not pr.blocked
    and p.starts_at <= now()
    and p.ends_at > now()
  order by p.unlock_all desc, p.starts_at desc
  limit 1;
$$;

-- Block or unblock one student. Unblocking moves the start and end of each
-- course that was still running when they were blocked forward by the time
-- they were blocked, so they continue on the same day with the same days left.
create or replace function public.set_blocked(p_user_id uuid, p_blocked boolean)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  result public.profiles;
  paused interval;
begin
  if not public.is_admin() then
    raise exception 'Only an admin can block students';
  end if;

  select * into result from public.profiles where id = p_user_id for update;
  if result.id is null then
    raise exception 'Student not found';
  end if;
  if result.is_admin then
    raise exception 'An admin cannot be blocked';
  end if;

  if coalesce(p_blocked, false) then
    if not result.blocked then
      update public.profiles
      set blocked = true, blocked_at = now()
      where id = p_user_id
      returning * into result;
    end if;
  elsif result.blocked then
    paused := now() - coalesce(result.blocked_at, now());
    if paused > interval '0' then
      update public.purchases
      set starts_at = starts_at + paused,
          ends_at = ends_at + paused
      where user_id = p_user_id
        and status = 'approved'
        and ends_at > result.blocked_at;
    end if;
    update public.profiles
    set blocked = false, blocked_at = null
    where id = p_user_id
    returning * into result;
  end if;

  return result;
end;
$$;

revoke execute on function public.set_blocked(uuid, boolean) from public, anon;
grant execute on function public.set_blocked(uuid, boolean) to authenticated;

-- Shows every blocked student.
select full_name, phone, blocked_at
from public.profiles
where blocked
order by blocked_at;
