-- LAB: separately reversible, no production application or Auth settings changes.
-- Requires service-role-only Edge caller that validates JWT with Auth /user first.
begin;
create schema ludi_admin_session_lab;
revoke all on schema ludi_admin_session_lab from public,anon,authenticated,service_role;
grant usage on schema ludi_admin_session_lab to service_role;
create table ludi_admin_session_lab.sessions(
 session_id uuid primary key,
 actor uuid not null,
 created_at timestamptz not null,
 last_activity timestamptz not null,
 revoked_at timestamptz
);
alter table ludi_admin_session_lab.sessions enable row level security;
revoke all on all tables in schema ludi_admin_session_lab from public,anon,authenticated,service_role;
-- JWT issuance can admit only a new, active Auth session, within 120s.
-- Any expired/revoked record stays as a tombstone; no reuse of session ID.
-- status/check do not renew. Only user-driven touch via protected Edge action renews.
create function ludi_admin_session_lab.gate(p_actor uuid,p_session uuid,p_issued_at bigint,p_expires_at bigint,p_action text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare n timestamptz; s ludi_admin_session_lab.sessions%rowtype;
begin
 if p_actor is null or p_session is null or p_action is null or p_action not in ('check','touch','end') or p_issued_at is null or p_expires_at is null or p_issued_at<1 or p_expires_at<=p_issued_at or p_expires_at-p_issued_at>3600 then return jsonb_build_object('allowed',false);end if;
 -- Serialize by physical Supabase Auth session; no client timestamps or roles.
 perform pg_advisory_xact_lock(hashtextextended(p_session::text,0));
 n:=clock_timestamp();
 if p_issued_at>extract(epoch from n)+30 or p_expires_at<=extract(epoch from n) then return jsonb_build_object('allowed',false);end if;
 select * into s from ludi_admin_session_lab.sessions where session_id=p_session for update;
 if p_action='end' then
  if s.session_id is not null and s.actor<>p_actor then return jsonb_build_object('allowed',false); end if;
  insert into ludi_admin_session_lab.sessions(session_id,actor,created_at,last_activity,revoked_at) values(p_session,p_actor,n,n,n) on conflict(session_id) do update set revoked_at=coalesce(ludi_admin_session_lab.sessions.revoked_at,n);
  return jsonb_build_object('allowed',true);
 end if;
 if not exists(select 1 from auth.sessions a where a.id=p_session and a.user_id=p_actor) then return jsonb_build_object('allowed',false);end if;
 if s.session_id is null then
  if p_issued_at<extract(epoch from n)-120 then return jsonb_build_object('allowed',false);end if;
  insert into ludi_admin_session_lab.sessions(session_id,actor,created_at,last_activity) values(p_session,p_actor,n,n);
  return jsonb_build_object('allowed',true);
 end if;
 if s.actor<>p_actor or s.revoked_at is not null then return jsonb_build_object('allowed',false);end if;
 if n-s.last_activity>=interval '30 minutes' then
  update ludi_admin_session_lab.sessions set revoked_at=n where session_id=p_session;
  return jsonb_build_object('allowed',false);
 end if;
 if p_action='touch' then update ludi_admin_session_lab.sessions set last_activity=n where session_id=p_session; end if;
 return jsonb_build_object('allowed',true);
end $$;
revoke all on function ludi_admin_session_lab.gate(uuid,uuid,bigint,bigint,text) from public,anon,authenticated,service_role;
grant execute on function ludi_admin_session_lab.gate(uuid,uuid,bigint,bigint,text) to service_role;
-- Exposed-schema RPC is INVOKER; the restricted definer lives in a private schema.
-- service_role Edge validates Auth /user, claims, role and passes actor explicitly.
create function public.ludi_admin_session_gate(p_actor uuid,p_session uuid,p_issued_at bigint,p_expires_at bigint,p_action text)
returns jsonb language sql security invoker set search_path='' as $$
 select ludi_admin_session_lab.gate(p_actor,p_session,p_issued_at,p_expires_at,p_action);
$$;
revoke all on function public.ludi_admin_session_gate(uuid,uuid,bigint,bigint,text) from public,anon,authenticated,service_role;
grant execute on function public.ludi_admin_session_gate(uuid,uuid,bigint,bigint,text) to service_role;
commit;
