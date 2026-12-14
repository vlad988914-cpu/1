-- Run once after confirming requests, profiles and submit_guest_request in staging.
begin;
set local lock_timeout='2s';
create table public.tm_ad_leads (
  request_id bigint primary key references public.requests(id) on delete cascade,
  gclid text not null check (gclid ~ '^[A-Za-z0-9_][A-Za-z0-9_-]{5,255}$'),
  consent_at timestamptz not null default now(),
  stage text not null default 'new' check(stage in ('new','invalid','qualified','paid')),
  qualified_at timestamptz, paid_at timestamptz, revenue numeric(14,2),
  changed_by uuid,
  check ((stage in ('qualified','paid')) = (qualified_at is not null)),
  check ((stage='paid') = (paid_at is not null)),
  check (case when stage='paid' then revenue is not null and revenue > 0 and revenue < 1e12 else revenue is null end)
);
alter table public.tm_ad_leads enable row level security;
revoke all on public.tm_ad_leads from public, anon, authenticated;
grant select on public.tm_ad_leads to authenticated;
create policy tm_dispatch_read on public.tm_ad_leads for select to authenticated
using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='dispatcher' and p.blocked is not true));

-- Neither the public request nor a notification contains the advertising ID.
create function public.tm_capture_ad() returns trigger
language plpgsql security definer set search_path='' as $$
declare click_id text := current_setting('tm.gclid',true);
begin
  if click_id ~ '^[A-Za-z0-9_][A-Za-z0-9_-]{5,255}$' then
    insert into public.tm_ad_leads(request_id,gclid) values(new.id,click_id);
  end if;
  return new;
exception when others then
  raise warning 'TM attribution unavailable: %', SQLSTATE;
  return new;
end $$;
revoke all on function public.tm_capture_ad() from public,anon,authenticated;
create trigger tm_record_attribution after insert on public.requests
for each row execute function public.tm_capture_ad();

-- Retain the original guest checks, notifications and signed-in RLS.
create function public.tm_submit_ad(payload jsonb, click_id text, guest boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare r public.requests%rowtype; result jsonb;
begin
  perform set_config('tm.gclid',click_id,true);
  if guest then
    select to_jsonb(public.submit_guest_request(
      p_type => payload->>'p_type', p_region => payload->>'p_region',
      p_date_from => (payload->>'p_date_from')::date,
      p_date_to => (payload->>'p_date_to')::date,
      p_with_operator => (payload->>'p_with_operator')::boolean,
      p_comment => payload->>'p_comment', p_contact => payload->>'p_contact',
      p_name => payload->>'p_name', p_hp => payload->>'p_hp'
    )) into result;
  else
    if auth.uid() is null then raise insufficient_privilege; end if;
    r := jsonb_populate_record(null::public.requests,payload);
    insert into public.requests(client_id,type,region,date_from,date_to,with_operator,
      budget,budget_unit,is_public,comment,contact,requester_name)
    values(auth.uid(),r.type,r.region,r.date_from,r.date_to,r.with_operator,
      r.budget,r.budget_unit,r.is_public,r.comment,r.contact,r.requester_name)
    returning id into r.id;
    result := jsonb_build_object('ok',true,'request_id',r.id);
  end if;
  perform set_config('tm.gclid','',true);
  return result;
end $$;
revoke all on function public.tm_submit_ad(jsonb,text,boolean) from public;
grant execute on function public.tm_submit_ad(jsonb,text,boolean) to anon,authenticated;

create function public.tm_outcome(rid bigint, next_stage text, amount numeric default null)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from public.profiles where id=auth.uid() and role='dispatcher' and blocked is not true)
    then raise insufficient_privilege; end if;
  update public.tm_ad_leads set stage=next_stage,changed_by=auth.uid(),
    qualified_at=case when next_stage='qualified' then now() else qualified_at end,
    paid_at=case when next_stage='paid' then now() end,
    revenue=case when next_stage='paid' then amount end
    where request_id=rid and
    ((stage='new' and next_stage in ('invalid','qualified')) or
     (stage='qualified' and next_stage='paid' and amount>0 and amount<1e12 and amount=round(amount,2)));
  if not found then raise exception 'Invalid or outdated outcome'; end if;
end $$;
revoke all on function public.tm_outcome(bigint,text,numeric) from public,anon;
grant execute on function public.tm_outcome(bigint,text,numeric) to authenticated;
notify pgrst, 'reload schema';
commit;
