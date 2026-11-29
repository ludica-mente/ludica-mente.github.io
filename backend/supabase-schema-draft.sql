-- DRAFT ONLY: not a migration, not executed. Convert through Supabase CLI after
-- confirming the dedicated Ludicamente project. Never run on the PGE database.
-- Service-role only access. No public content or health information here.
begin;
create schema if not exists ludi_private;
revoke all on schema ludi_private from public, anon, authenticated;
grant usage on schema ludi_private to service_role;

create table ludi_private.admin_members (
 user_id uuid primary key references auth.users(id) on delete cascade,
 enabled boolean not null default false,
 can_manage_providers boolean not null default false,
 created_at timestamptz not null default now()
);
create table ludi_private.quota_groups (
 id uuid primary key default gen_random_uuid(),
 label text not null check (length(label) between 1 and 120),
 enabled boolean not null default false,
 zero_charge_verified boolean not null default false,
 policy_verified_at timestamptz,
 day_requests integer not null check(day_requests>0),
 day_tokens bigint not null check(day_tokens>0),
 minute_requests integer not null check(minute_requests>0),
 reset_zone text not null,
 reset_time time not null
);
create table ludi_private.providers (
 id uuid primary key default gen_random_uuid(),
 quota_group_id uuid not null references ludi_private.quota_groups(id),
 family text not null check(family in ('gemini','openai','xai','groq','huggingface')),
 label text not null check(length(label) between 1 and 120),
 model text not null check(length(model) between 1 and 200),
 model_approved boolean not null default false,
 enabled boolean not null default false,
 priority integer not null default 100 check(priority between 1 and 1000),
 max_output_tokens integer not null default 256 check(max_output_tokens between 1 and 512),
 cooldown_until timestamptz,
 secret_envelope jsonb not null check(jsonb_typeof(secret_envelope)='object' and secret_envelope ?& array['version','iv','ciphertext','tag']),
 created_at timestamptz not null default now()
);
create table ludi_private.reservations (
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null,
 provider_id uuid not null references ludi_private.providers(id),
 group_id uuid not null references ludi_private.quota_groups(id),
 day_start timestamptz not null,
 minute_start timestamptz not null,
 reserved_tokens bigint not null check(reserved_tokens>0),
 actual_tokens bigint check(actual_tokens>=0),
 status text not null default 'reserved' check(status in ('reserved','confirmed','uncertain')),
 created_at timestamptz not null default now(),
 unique(request_id,provider_id)
);
create index ludi_reservations_day on ludi_private.reservations(group_id,day_start);
create index ludi_reservations_minute on ludi_private.reservations(group_id,minute_start);
create table ludi_private.audit_events (
 id uuid primary key default gen_random_uuid(),
 actor_id uuid references auth.users(id) on delete set null,
 operation text not null check(operation in ('provider_create','provider_rotate','provider_disable','quota_configure')),
 target_id uuid,
 created_at timestamptz not null default now()
);
alter table ludi_private.admin_members enable row level security;
alter table ludi_private.quota_groups enable row level security;
alter table ludi_private.providers enable row level security;
alter table ludi_private.reservations enable row level security;
alter table ludi_private.audit_events enable row level security;
revoke all on all tables in schema ludi_private from public, anon, authenticated;
grant select,insert,update on ludi_private.admin_members,ludi_private.quota_groups,ludi_private.providers,ludi_private.reservations to service_role;
grant select,insert on ludi_private.audit_events to service_role;

-- The gateway must additionally authorize each session, enforce global caps,
-- abuse prevention and consent BEFORE calling this function.
-- Account group row lock serializes all models/keys sharing the quota.
create function public.ludi_reserve_attempt(p_provider uuid,p_request uuid,p_estimate bigint)
returns uuid language plpgsql security invoker set search_path='' as $$
declare
 p ludi_private.providers%rowtype; g ludi_private.quota_groups%rowtype;
 t timestamptz:=clock_timestamp(); local_t timestamp; day_t timestamp;
 day_begin timestamptz; minute_begin timestamptz; used_requests bigint; used_tokens bigint;
 used_minute bigint; reserved_id uuid;
begin
 if p_request is null or p_estimate is null or p_estimate<=0 then return null; end if;
 select * into p from ludi_private.providers where id=p_provider;
 if not found then return null; end if;
 select * into g from ludi_private.quota_groups where id=p.quota_group_id for update;
 if not found or not g.enabled or not g.zero_charge_verified or g.policy_verified_at is null then return null; end if;
 select * into p from ludi_private.providers where id=p_provider for share;
 if not found or p.quota_group_id<>g.id or not p.enabled or not p.model_approved or p.cooldown_until>t or p_estimate<p.max_output_tokens then return null; end if;
 if not exists(select 1 from pg_catalog.pg_timezone_names where name=g.reset_zone) then return null; end if;
 local_t:=t at time zone g.reset_zone;
 day_t:=local_t::date+g.reset_time;
 if local_t<day_t then day_t:=day_t-interval '1 day'; end if;
 day_begin:=day_t at time zone g.reset_zone;
 minute_begin:=date_trunc('minute',t);
 select count(*),coalesce(sum(case when status='confirmed' and actual_tokens is not null then actual_tokens else reserved_tokens end),0)
 into used_requests,used_tokens from ludi_private.reservations where group_id=g.id and day_start=day_begin;
 select count(*) into used_minute from ludi_private.reservations where group_id=g.id and minute_start=minute_begin;
 if used_requests>=g.day_requests or used_tokens+p_estimate>g.day_tokens or used_minute>=g.minute_requests then return null; end if;
 insert into ludi_private.reservations(request_id,provider_id,group_id,day_start,minute_start,reserved_tokens)
 values(p_request,p.id,g.id,day_begin,minute_begin,p_estimate)
 on conflict(request_id,provider_id) do nothing returning id into reserved_id;
 return reserved_id;
end; $$;
revoke all on function public.ludi_reserve_attempt(uuid,uuid,bigint) from public,anon,authenticated;
grant execute on function public.ludi_reserve_attempt(uuid,uuid,bigint) to service_role;

-- Settle exactly once. Preserve charges for uncertain calls, even after reset.
create function public.ludi_settle_attempt(p_id uuid,p_actual bigint,p_confirmed boolean)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if p_confirmed is true and p_actual is not null and p_actual<0 then return false; end if;
 update ludi_private.reservations set
 status=case when p_confirmed is true and p_actual is not null then 'confirmed' else 'uncertain' end,
 actual_tokens=case when p_confirmed is true then p_actual else null end
 where id=p_id and status='reserved';
 return found;
end; $$;
revoke all on function public.ludi_settle_attempt(uuid,bigint,boolean) from public,anon,authenticated;
grant execute on function public.ludi_settle_attempt(uuid,bigint,boolean) to service_role;
commit;
-- Required prior to migration: test privileges using anon/authenticated/service_role,
-- concurrent reservations, duplicate retries, calendar/DST boundary, global and
-- session cap, key rotation, audit, provider disabling race and restore. No real
-- endpoints have been deployed. Do not expose ludi_private via Data API.
