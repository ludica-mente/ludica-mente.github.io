-- STAGED INSTALLATION SQL. Not applied. Do not run in Alpha e Ômega.
-- Fresh dedicated Supabase project only; validate in local PostgreSQL/Supabase first.
begin;
create schema ludi_v085;
revoke all on schema ludi_v085 from public, anon, authenticated;
grant usage on schema ludi_v085 to service_role;
create table ludi_v085.members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  admin boolean not null default false,
  roles text[] not null default '{}' check(roles <@ array['editorial','certificates','reports','ai']::text[]),
  eligible boolean not null default false,
  active boolean not null default true
);
create table ludi_v085.settings (
  singleton boolean primary key default true check(singleton),
  generation_enabled boolean not null default false,
  global_caps jsonb not null default '{}',
  session_caps jsonb not null default '{}',
  strategy text not null default 'quota-aware' check(strategy in ('quota-aware','least-busy','latency'))
);
insert into ludi_v085.settings(singleton) values(true);
create table ludi_v085.groups (
 id uuid primary key, label text not null check(length(label) between 1 and 120),
 caps jsonb not null, enabled boolean not null default false,
 verified_until timestamptz, cooldown_until timestamptz
);
create table ludi_v085.providers (
 id uuid primary key, group_id uuid not null references ludi_v085.groups(id),
 config jsonb not null, envelope jsonb, revision integer not null default 1 check(revision>0),
 enabled boolean not null default false, model_approved boolean not null default false,
 zero_charge_verified boolean not null default false, verified_until timestamptz,
 verified_reservation_tokens integer check(verified_reservation_tokens between 1 and 1000000),
 revoked boolean not null default false, cooldown_until timestamptz, failures integer not null default 0
);
create table ludi_v085.content (
 id uuid primary key, title text not null check(length(title) between 1 and 200),
 body text not null check(length(body) between 1 and 12000),
 source text not null check(length(source) between 1 and 500), revision integer not null default 1,
 status text not null default 'draft' check(status in ('draft','approved','archived'))
);
create table ludi_v085.requests (
 id uuid primary key, actor uuid not null, created_at timestamptz not null default now(),
 status text not null default 'running' check(status in ('running','ready','quota','no_context','unavailable'))
);
create table ludi_v085.attempts (
 id uuid primary key default gen_random_uuid(), request_id uuid not null references ludi_v085.requests(id),
 actor uuid not null, provider_id uuid not null references ludi_v085.providers(id), group_id uuid not null references ludi_v085.groups(id),
 revision integer not null, estimate integer not null check(estimate between 1 and 1000000),
 charged integer not null check(charged>=estimate), created_at timestamptz not null default now(),
 claimed boolean not null default false, settled boolean not null default false,
 outcome text, unique(request_id,provider_id)
);
create index on ludi_v085.attempts(created_at);
create index on ludi_v085.attempts(actor,created_at);
create index on ludi_v085.attempts(group_id,created_at);
create index on ludi_v085.attempts(provider_id,created_at);
create table ludi_v085.admin_records (
 id uuid primary key, kind text not null check(kind in ('materials','activities','team','service','events','projects','partners','courses','enrollments','assessments','certificates','backups','maintenance')),
 title text not null check(length(title) between 1 and 180),
 fields jsonb not null check(jsonb_typeof(fields)='object' and octet_length(fields::text)<=16000),
 status text not null default 'draft' check(status in ('draft','active','archived')),
 revision integer not null default 1 check(revision>0),
 updated_at timestamptz not null default now()
);
create index on ludi_v085.admin_records(kind,updated_at desc,id);
create table ludi_v085.issued_certificates (
 id uuid primary key default gen_random_uuid(), request_id uuid not null unique references ludi_v085.admin_records(id),
 assessment_id uuid not null unique references ludi_v085.admin_records(id),
 course_title text not null, hours integer not null check(hours between 1 and 10000), participant_code text not null,
 issued_at timestamptz not null default now(), revoked_at timestamptz, reason text
);
create table ludi_v085.editorial_reviews (
 id uuid primary key default gen_random_uuid(), content_id uuid not null references ludi_v085.content(id),
 revision integer not null, actor uuid not null, decision text not null check(decision in ('approved','withdrawn')),
 evidence text not null check(length(evidence) between 1 and 500), created_at timestamptz not null default now()
);
create table ludi_v085.private_files (
 id uuid primary key default gen_random_uuid(), material_id uuid not null references ludi_v085.admin_records(id), material_revision integer not null,
 object_path text not null unique, bytes integer not null check(bytes between 16 and 5242880), sha256 text not null check(sha256 ~ '^[0-9a-f]{64}$'),
 state text not null default 'pending' check(state in ('pending','stored')), review_state text not null default 'pending' check(review_state in ('pending','approved','withdrawn')), review_evidence text, reviewed_at timestamptz, created_at timestamptz not null default now()
);
create table ludi_v085.integration_reviews (
 id uuid primary key default gen_random_uuid(), target uuid not null, actor uuid not null, evidence text not null,
 expires_at timestamptz not null, created_at timestamptz not null default now()
);
create table ludi_v085.invite_tickets (
 id uuid primary key default gen_random_uuid(), actor uuid not null, created_at timestamptz not null default now(), completed boolean not null default false
);
create table ludi_v085.video_library (
 id uuid primary key,
 kind text not null check(kind in ('video','playlist')),
 youtube_id text not null check((kind='video' and youtube_id ~ '^[A-Za-z0-9_-]{11}$') or (kind='playlist' and youtube_id ~ '^[A-Za-z0-9_-]{12,100}$')),
 topic text not null check(topic in ('autismo','tea-suporte-1','tea-suporte-2','tea-suporte-3','tea-tdah','tdah','altas-habilidades','dupla-excepcionalidade','avaliacao-cognitiva','identificacao','desenvolvimento','comunicacao','sensorial','aprendizagem','inclusao','emocoes','parentalidade','rotina','brincar','direitos','producao')),
 origin text not null check(origin in ('curated','original')),
 title text not null check(length(title) between 1 and 180),
 channel text not null check(length(channel) between 1 and 120),
 description text not null check(length(description) between 1 and 600),
 status text not null default 'draft' check(status in ('draft','approved','archived')),
 revision integer not null default 1 check(revision>0),
 review_evidence text, reviewed_at timestamptz, updated_at timestamptz not null default now(),
 unique(kind,youtube_id,topic)
);
create index on ludi_v085.video_library(status,topic,updated_at desc);
create table ludi_v085.audit (
 id bigint generated always as identity primary key, actor uuid not null,
 action text not null, target uuid, created_at timestamptz not null default now()
);
-- No browser policies; all tables are private. Even authenticated users have no direct access.
do $$
declare t text;
begin
 foreach t in array array['members','settings','groups','providers','content','requests','attempts','admin_records','issued_certificates','editorial_reviews','private_files','integration_reviews','invite_tickets','video_library','audit'] loop
  execute format('alter table ludi_v085.%I enable row level security',t);
  execute format('revoke all on ludi_v085.%I from public, anon, authenticated',t);
  execute format('grant select,insert,update on ludi_v085.%I to service_role',t);
 end loop;
end $$;
grant usage on all sequences in schema ludi_v085 to service_role;
revoke update on ludi_v085.audit from service_role;
-- UTC fixed calendar windows. Reservations count conservatively even on rejection or uncertain outcome.
create function ludi_v085.scope_snapshot(p_scope text,p_actor uuid,p_group uuid,p_provider uuid,p_caps jsonb,p_now timestamptz)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare w text; s timestamptz; e timestamptz; cap_r bigint; cap_t bigint; used_r bigint; used_t bigint; limits jsonb:='[]'; counters jsonb:='[]'; ident text;
begin
 foreach w in array array['minute','daily','monthly'] loop
  s:=case w when 'minute' then date_trunc('minute',p_now,'UTC') when 'daily' then date_trunc('day',p_now,'UTC') else date_trunc('month',p_now,'UTC') end;
  e:=case w when 'minute' then s+interval '1 minute' when 'daily' then s+interval '1 day' else ((s at time zone 'UTC')+interval '1 month') at time zone 'UTC' end;
  cap_r:=(p_caps->>(w||'Requests'))::bigint; cap_t:=(p_caps->>(w||'Tokens'))::bigint;
  if cap_r is null or cap_t is null or cap_r<1 or cap_t<1 or cap_r>100000000 or cap_t>100000000 then return null; end if;
  select count(*),coalesce(sum(charged),0) into used_r,used_t from ludi_v085.attempts
   where created_at>=s and created_at<e and (p_scope='global' or (p_scope='session' and actor=p_actor) or (p_scope='account' and group_id=p_group) or (p_scope='model' and provider_id=p_provider));
  ident:=p_scope||':'||w;
  limits:=limits||jsonb_build_array(jsonb_build_object('id',ident,'requests',cap_r,'tokens',cap_t,'startsAt',(extract(epoch from s)*1000)::bigint,'endsAt',(extract(epoch from e)*1000)::bigint));
  counters:=counters||jsonb_build_array(jsonb_build_object('id',ident,'requests',used_r,'tokens',used_t,'startsAt',(extract(epoch from s)*1000)::bigint));
 end loop;
 return jsonb_build_object('limits',limits,'counters',counters);
exception when invalid_text_representation or numeric_value_out_of_range then return null;
end $$;
revoke all on function ludi_v085.scope_snapshot(text,uuid,uuid,uuid,jsonb,timestamptz) from public,anon,authenticated;
grant execute on function ludi_v085.scope_snapshot(text,uuid,uuid,uuid,jsonb,timestamptz) to service_role;
create function public.ludi_server_rpc(p_action text,p_actor uuid,p_data jsonb default '{}')
returns jsonb language plpgsql security invoker set search_path='' as $$
declare m ludi_v085.members%rowtype; cfg ludi_v085.settings%rowtype; row_p record; a ludi_v085.attempts%rowtype;
 id_v uuid; rev integer; estimate_v integer; q jsonb; scopes jsonb; candidates jsonb:='[]'; c jsonb; lim jsonb; counter jsonb;
 now_v timestamptz:=clock_timestamp(); changed integer; active_count integer; config_v jsonb; outcome_v text;
begin
 perform pg_advisory_xact_lock(8145085);
 now_v:=clock_timestamp();
 select * into m from ludi_v085.members where user_id=p_actor and active;
 select * into cfg from ludi_v085.settings where singleton;
 if p_action='access' then return jsonb_build_object('admin',coalesce(m.admin,false),'eligible',coalesce(m.eligible,false),'roles',coalesce(to_jsonb(m.roles),'[]'::jsonb),'generationEnabled',coalesce(cfg.generation_enabled,false)); end if;
 -- Serialize all administrative writes and reservations, including claim/settle.
 -- Read-only actions may also take the lock to return consistent snapshots.
 if p_action in ('video_list','video_save','video_approve','video_archive','video_restore','report','certificate_list','certificate_issue','certificate_revoke','certificate_verify','certificate_pdf','editorial_list','editorial_approve','editorial_withdraw','file_list','file_prepare','file_complete','file_download','file_approve','file_withdraw','release_manifest','ai_review','ai_disable','ai_settings','group_review','roles_set','invite_reserve','invite_complete') then
  if not coalesce(m.admin,false) and not coalesce((case
   when p_action='report' then 'reports'
   when p_action like 'certificate_%' then 'certificates'
   when p_action like 'video_%' or p_action like 'editorial_%' or p_action like 'file_%' or p_action='release_manifest' then 'editorial'
   when p_action like 'ai_%' or p_action='group_review' then 'ai'
   else 'owner' end)=any(m.roles),false) then raise exception 'forbidden'; end if;
  id_v:=(p_data->>'id')::uuid; rev:=(p_data->>'revision')::integer;
  if p_action='video_list' then return coalesce((select jsonb_agg(to_jsonb(x)) from (select id,kind,youtube_id,topic,origin,title,channel,description,status,revision from ludi_v085.video_library order by updated_at desc,id limit 200)x),'[]');
  elsif p_action='video_save' then
   if rev is null then
    if (select count(*) from ludi_v085.video_library)>=200 then raise exception 'catalog capacity'; end if;
    insert into ludi_v085.video_library(id,kind,youtube_id,topic,origin,title,channel,description) values(id_v,p_data->>'kind',p_data->>'youtubeId',p_data->>'topic',p_data->>'origin',p_data->>'title',p_data->>'channel',p_data->>'description');
   else
    update ludi_v085.video_library set kind=p_data->>'kind',youtube_id=p_data->>'youtubeId',topic=p_data->>'topic',origin=p_data->>'origin',title=p_data->>'title',channel=p_data->>'channel',description=p_data->>'description',status='draft',review_evidence=null,reviewed_at=null,revision=revision+1,updated_at=now_v where id=id_v and revision=rev and status<>'archived';
    get diagnostics changed=row_count; if changed<>1 then raise exception 'stale video'; end if;
   end if;
  elsif p_action in ('video_approve','video_archive','video_restore') then
   update ludi_v085.video_library set status=case p_action when 'video_approve' then 'approved' when 'video_archive' then 'archived' else 'draft' end,
    review_evidence=case when p_action='video_approve' then p_data->>'evidence' else null end,
    reviewed_at=case when p_action='video_approve' then now_v else null end,
    revision=revision+1,updated_at=now_v
   where id=id_v and revision=rev and ((p_action='video_approve' and status='draft' and length(p_data->>'evidence') between 1 and 500) or (p_action='video_archive' and status<>'archived') or (p_action='video_restore' and status='archived'));
   get diagnostics changed=row_count; if changed<>1 then raise exception 'invalid video transition'; end if;
  elsif p_action='report' then return jsonb_build_object(
   'records',coalesce((select jsonb_agg(to_jsonb(x)) from (select kind,status,count(*) as total from ludi_v085.admin_records group by kind,status order by kind,status)x),'[]'),
   'members',(select count(*) from ludi_v085.members where active),
   'certificates',(select count(*) from ludi_v085.issued_certificates where revoked_at is null),
   'requests',coalesce((select jsonb_agg(to_jsonb(x)) from (select status,count(*) as total from ludi_v085.requests where created_at>=now_v-interval '30 days' group by status)x),'[]'),
   'files',(select count(*) from ludi_v085.private_files where state='stored'));
  elsif p_action='certificate_list' then return coalesce((select jsonb_agg(to_jsonb(x)) from (select id,request_id,course_title,hours,participant_code,issued_at,revoked_at from ludi_v085.issued_certificates order by issued_at desc limit 100)x),'[]');
  elsif p_action='certificate_verify' then return coalesce((select jsonb_build_object('valid',revoked_at is null,'id',id,'course',course_title,'hours',hours,'issuedAt',issued_at) from ludi_v085.issued_certificates where id=id_v),'{"valid":false}');
  elsif p_action='certificate_pdf' then
   select to_jsonb(cert) into q from (select id,course_title,hours,participant_code,issued_at,revoked_at from ludi_v085.issued_certificates where id=id_v and revoked_at is null) cert;
   if q is null then raise exception 'certificate unavailable'; end if;
   insert into ludi_v085.audit(actor,action,target) values(p_actor,p_action,id_v);
   return q;
  elsif p_action='certificate_issue' then
   insert into ludi_v085.issued_certificates(request_id,assessment_id,course_title,hours,participant_code)
   select r.id,assessment_row.id,course_row.title,(course_row.fields->>'hours')::integer,e.fields->>'participant'
   from ludi_v085.admin_records r join ludi_v085.admin_records assessment_row on assessment_row.id=(r.fields->>'assessment')::uuid
    join ludi_v085.admin_records e on e.id=(assessment_row.fields->>'enrollment')::uuid join ludi_v085.admin_records course_row on course_row.id=(e.fields->>'course')::uuid
   where r.id=id_v and r.kind='certificates' and r.status='active' and r.revision=rev and assessment_row.kind='assessments' and assessment_row.status='active' and assessment_row.fields->>'result'='Aprovado' and e.kind='enrollments' and e.status='active' and course_row.kind='courses' and course_row.status='active'
   returning id into id_v;
   if id_v is null then raise exception 'certificate prerequisites'; end if;
  elsif p_action='certificate_revoke' then
   update ludi_v085.issued_certificates set revoked_at=now_v,reason=p_data->>'reason' where id=id_v and revoked_at is null;
   get diagnostics changed=row_count; if changed<>1 then raise exception 'invalid certificate'; end if;
  elsif p_action='editorial_list' then return coalesce((select jsonb_agg(to_jsonb(x)) from (select id,title,revision,status from ludi_v085.content order by title limit 200)x),'[]');
  elsif p_action in ('editorial_approve','editorial_withdraw') then
   update ludi_v085.content set status=case when p_action='editorial_approve' then 'approved' else 'draft' end,revision=revision+1
    where id=id_v and revision=rev and status=case when p_action='editorial_approve' then 'draft' else 'approved' end;
   get diagnostics changed=row_count; if changed<>1 then raise exception 'stale content'; end if;
   insert into ludi_v085.editorial_reviews(content_id,revision,actor,decision,evidence) values(id_v,rev,p_actor,case when p_action='editorial_approve' then 'approved' else 'withdrawn' end,p_data->>'evidence');
  elsif p_action='file_list' then return coalesce((select jsonb_agg(to_jsonb(x)) from (select id,material_id,material_revision,bytes,sha256,state,review_state,reviewed_at,created_at from ludi_v085.private_files order by created_at desc limit 100)x),'[]');
  elsif p_action='file_download' then
   select jsonb_build_object('path',object_path,'bytes',bytes,'sha256',sha256) into q from ludi_v085.private_files where id=id_v and state='stored';
   if q is null then raise exception 'file unavailable'; end if;
   insert into ludi_v085.audit(actor,action,target) values(p_actor,p_action,id_v);
   return q;
  elsif p_action='file_approve' then
   -- Approval is bound to immutable bytes and the exact active editorial record revision.
   update ludi_v085.private_files pf set review_state='approved',review_evidence=p_data->>'evidence',reviewed_at=now_v
    where pf.id=id_v and pf.state='stored' and pf.review_state in ('pending','withdrawn') and pf.sha256=p_data->>'sha256'
    and exists(select 1 from ludi_v085.admin_records rec where rec.id=pf.material_id and rec.revision=pf.material_revision and rec.kind='materials' and rec.status='active' and rec.fields->>'rights'='Autorizado' and rec.fields->>'review'='Revisado');
   get diagnostics changed=row_count; if changed<>1 then raise exception 'review prerequisites'; end if;
  elsif p_action='file_withdraw' then
   update ludi_v085.private_files set review_state='withdrawn',review_evidence=p_data->>'evidence',reviewed_at=now_v where id=id_v and review_state='approved';
   get diagnostics changed=row_count; if changed<>1 then raise exception 'file not approved'; end if;
  elsif p_action='release_manifest' then
   -- Internal handoff only. No Storage path, signed URL, private evidence or write to public Git.
   return coalesce((select jsonb_agg(to_jsonb(x)) from (select pf.id,pf.material_id,pf.material_revision,rec.title,pf.bytes,pf.sha256,pf.reviewed_at from ludi_v085.private_files pf join ludi_v085.admin_records rec on rec.id=pf.material_id and rec.revision=pf.material_revision where pf.state='stored' and pf.review_state='approved' and rec.kind='materials' and rec.status='active' and rec.fields->>'rights'='Autorizado' and rec.fields->>'review'='Revisado' order by pf.reviewed_at desc limit 200)x),'[]');
  elsif p_action='file_prepare' then
   if not exists(select 1 from ludi_v085.admin_records where id=id_v and kind='materials' and revision=rev and status<>'archived') then raise exception 'material unavailable'; end if;
   if (select count(*) from ludi_v085.private_files where material_id=id_v and created_at>now_v-interval '1 day')>=10 then raise exception 'upload limit'; end if;
   insert into ludi_v085.private_files(material_id,material_revision,object_path,bytes,sha256) values(id_v,rev,id_v::text||'/'||gen_random_uuid()::text||'.pdf',(p_data->>'bytes')::integer,p_data->>'hash') returning id,object_path into id_v,outcome_v;
   insert into ludi_v085.audit(actor,action,target) values(p_actor,p_action,id_v);
   return jsonb_build_object('id',id_v,'objectPath',outcome_v);
  elsif p_action='file_complete' then
   update ludi_v085.private_files set state='stored' where id=id_v and state='pending';
   get diagnostics changed=row_count; if changed<>1 then raise exception 'invalid file'; end if;
  elsif p_action='roles_set' then
   if not coalesce(m.admin,false) or id_v=p_actor then raise exception 'forbidden'; end if;
   update ludi_v085.members set roles=array(select jsonb_array_elements_text(p_data->'roles')) where user_id=id_v and not admin;
   get diagnostics changed=row_count; if changed<>1 then raise exception 'member unavailable'; end if;
  elsif p_action='invite_reserve' then
   if (select count(*) from ludi_v085.invite_tickets where actor=p_actor and created_at>now_v-interval '1 hour')>=5 then raise exception 'invite limit'; end if;
   insert into ludi_v085.invite_tickets(actor) values(p_actor) returning id into id_v;
   return jsonb_build_object('id',id_v);
  elsif p_action='invite_complete' then
   update ludi_v085.invite_tickets set completed=true where id=(p_data->>'ticket')::uuid and actor=p_actor and not completed;
   get diagnostics changed=row_count; if changed<>1 then raise exception 'invalid invite'; end if;
   insert into ludi_v085.members(user_id,active,eligible,admin) values(id_v,false,false,false) on conflict do nothing;
  elsif p_action='ai_disable' then
   update ludi_v085.settings set generation_enabled=false where singleton;
  elsif p_action='ai_settings' then
   -- Global gate remains separate from the Edge environment gate.
   update ludi_v085.settings set generation_enabled=(p_data->>'enabled')::boolean,global_caps=p_data->'global',session_caps=p_data->'session',strategy=p_data->>'strategy' where singleton;
  elsif p_action='group_review' then
   update ludi_v085.groups set enabled=true,verified_until=now_v+make_interval(days=>(p_data->>'days')::integer) where id=id_v;
   get diagnostics changed=row_count; if changed<>1 then raise exception 'group missing'; end if;
   insert into ludi_v085.integration_reviews(target,actor,evidence,expires_at) values(id_v,p_actor,p_data->>'evidence',now_v+make_interval(days=>(p_data->>'days')::integer));
  elsif p_action='ai_review' then
   update ludi_v085.providers p set enabled=true,model_approved=true,zero_charge_verified=true,verified_until=now_v+make_interval(days=>(p_data->>'days')::integer),verified_reservation_tokens=(p_data->>'reservation')::integer,revision=revision+1
    where p.id=id_v and p.revision=rev and not p.revoked and p.envelope is not null and (p_data->>'reservation')::integer >= (p.config->>'maxOutputTokens')::integer
    and exists(select 1 from ludi_v085.groups g where g.id=p.group_id and g.enabled and g.verified_until>now_v)
    and not exists(select 1 from ludi_v085.attempts pending_attempt where pending_attempt.provider_id=p.id and not pending_attempt.settled);
   get diagnostics changed=row_count; if changed<>1 then raise exception 'provider not eligible'; end if;
   insert into ludi_v085.integration_reviews(target,actor,evidence,expires_at) values(id_v,p_actor,p_data->>'evidence',now_v+make_interval(days=>(p_data->>'days')::integer));
  end if;
  insert into ludi_v085.audit(actor,action,target) values(p_actor,p_action,id_v);
  return jsonb_build_object('ok',true,'id',id_v);
 end if;
 if p_action in ('providers','monitor','create_provider','edit_provider','rotate_provider','revoke_provider','content_list','content_save','content_archive','create_group','module_list','module_save','module_state','member_list','member_update') then
  if not coalesce(m.admin,false) then raise exception 'forbidden'; end if;
  if p_action='member_list' then
   return coalesce((select jsonb_agg(to_jsonb(x)) from (select user_id,admin,eligible,active,roles from ludi_v085.members order by user_id limit 200)x),'[]');
  elsif p_action='member_update' then
   id_v:=(p_data->>'id')::uuid;
   if id_v=p_actor or ((p_data->>'eligible')::boolean and not (p_data->>'active')::boolean) then raise exception 'invalid member'; end if;
   update ludi_v085.members set active=(p_data->>'active')::boolean,eligible=(p_data->>'eligible')::boolean where user_id=id_v and not admin;
   get diagnostics changed=row_count; if changed<>1 then raise exception 'member unavailable'; end if;
   insert into ludi_v085.audit(actor,action,target) values(p_actor,p_action,id_v);
   return '{"ok":true}';
  elsif p_action='module_list' then
   return coalesce((select jsonb_agg(to_jsonb(x)) from (select id,kind,title,fields as values,status,revision,updated_at from ludi_v085.admin_records where kind=p_data->>'kind' order by updated_at desc,id limit 50 offset least(100000,greatest(0,coalesce((p_data->>'offset')::integer,0))))x),'[]');
  elsif p_action in ('module_save','module_state') then
   id_v:=(p_data->>'id')::uuid; rev:=(p_data->>'revision')::integer;
   -- Do not invalidate a course, enrollment or assessment with dependent nonarchived records.
   if (p_action='module_save' and rev is not null or p_action='module_state' and p_data->>'status'='archived') and exists(
     select 1 from ludi_v085.admin_records r where r.status<>'archived' and
       ((p_data->>'kind'='courses' and r.kind='enrollments' and r.fields->>'course'=id_v::text)
       or (p_data->>'kind'='enrollments' and r.kind='assessments' and r.fields->>'enrollment'=id_v::text)
       or (p_data->>'kind'='assessments' and r.kind='certificates' and r.fields->>'assessment'=id_v::text))
   ) then raise exception 'dependent records exist'; end if;
   if p_action='module_save' then
    q:=p_data->'values';
    if p_data->>'kind'='enrollments' and not exists(select 1 from ludi_v085.admin_records where id=(q->>'course')::uuid and kind='courses' and status='active') then raise exception 'course unavailable'; end if;
    if p_data->>'kind'='assessments' and not exists(select 1 from ludi_v085.admin_records where id=(q->>'enrollment')::uuid and kind='enrollments' and status='active') then raise exception 'enrollment unavailable'; end if;
    if p_data->>'kind'='certificates' and not exists(select 1 from ludi_v085.admin_records where id=(q->>'assessment')::uuid and kind='assessments' and status='active' and fields->>'result'='Aprovado') then raise exception 'assessment unavailable'; end if;
    if rev is null then insert into ludi_v085.admin_records(id,kind,title,fields) values(id_v,p_data->>'kind',p_data->>'title',q);
    else
     update ludi_v085.admin_records set title=p_data->>'title',fields=q,status='draft',revision=revision+1,updated_at=now_v where id=id_v and kind=p_data->>'kind' and revision=rev and status<>'archived';
     get diagnostics changed=row_count; if changed<>1 then raise exception 'stale revision'; end if;
    end if;
   else
    select fields into q from ludi_v085.admin_records where id=id_v and kind=p_data->>'kind' and revision=rev;
    if not found then raise exception 'stale revision'; end if;
    if p_data->>'status'='active' then
     if p_data->>'kind'='materials' and (q->>'rights'<>'Autorizado' or q->>'review'<>'Revisado') then raise exception 'review pending'; end if;
     if p_data->>'kind'='enrollments' and not exists(select 1 from ludi_v085.admin_records where id=(q->>'course')::uuid and kind='courses' and status='active') then raise exception 'course unavailable'; end if;
     if p_data->>'kind'='assessments' and not exists(select 1 from ludi_v085.admin_records where id=(q->>'enrollment')::uuid and kind='enrollments' and status='active') then raise exception 'enrollment unavailable'; end if;
     if p_data->>'kind'='certificates' and not exists(select 1 from ludi_v085.admin_records where id=(q->>'assessment')::uuid and kind='assessments' and status='active' and fields->>'result'='Aprovado') then raise exception 'assessment unavailable'; end if;
    end if;
    update ludi_v085.admin_records set status=p_data->>'status',revision=revision+1,updated_at=now_v where id=id_v and revision=rev and kind=p_data->>'kind' and ((status='draft' and p_data->>'status' in ('active','archived')) or (status='active' and p_data->>'status'='archived') or (status='archived' and p_data->>'status'='draft'));
    get diagnostics changed=row_count; if changed<>1 then raise exception 'invalid transition'; end if;
   end if;
   insert into ludi_v085.audit(actor,action,target) values(p_actor,p_action,id_v);
   return jsonb_build_object('ok',true,'id',id_v);
  elsif p_action='providers' then return jsonb_build_object(
   'providers',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'revision',p.revision,'provider',p.config,'enabled',p.enabled,'revoked',p.revoked,'credentialStored',p.envelope is not null,'verifiedUntil',p.verified_until,'failures',p.failures) order by p.id) from ludi_v085.providers p),'[]'),
   'groups',coalesce((select jsonb_agg(jsonb_build_object('id',g.id,'label',g.label,'enabled',g.enabled,'caps',g.caps) order by g.label) from ludi_v085.groups g),'[]'));
  elsif p_action='monitor' then return jsonb_build_object('generationEnabled',cfg.generation_enabled,'requestsToday',(select count(*) from ludi_v085.attempts where created_at>=date_trunc('day',now_v,'UTC')),'reservedTokensToday',(select coalesce(sum(charged),0) from ludi_v085.attempts where created_at>=date_trunc('day',now_v,'UTC')),'unsettled',(select count(*) from ludi_v085.attempts where not settled),'events',coalesce((select jsonb_agg(to_jsonb(x)) from (select action,target,created_at from ludi_v085.audit order by id desc limit 50) x),'[]'));
  elsif p_action='content_list' then return coalesce((select jsonb_agg(to_jsonb(x)) from (select id,title,body,source,revision,status from ludi_v085.content order by title limit 200)x),'[]');
  end if;
  id_v:=(p_data->>'id')::uuid; rev:=(p_data->>'revision')::integer;
  if p_action='create_group' then
   insert into ludi_v085.groups(id,label,caps) values(id_v,p_data->>'label',p_data->'caps');
  elsif p_action='create_provider' then
   config_v:=p_data->'provider';
   insert into ludi_v085.providers(id,group_id,config,envelope) values(id_v,(config_v->>'groupId')::uuid,config_v,p_data->'envelope');
  elsif p_action in ('edit_provider','rotate_provider','revoke_provider') then
   -- A live reservation prevents key changes; uncertain calls remain held until reconciliation.
   if exists(select 1 from ludi_v085.attempts where provider_id=id_v and not settled) then raise exception 'pending reservation'; end if;
   if p_action='edit_provider' and exists(select 1 from ludi_v085.providers where id=id_v and config->>'family'<>p_data->'provider'->>'family') then raise exception 'provider family immutable'; end if;
   update ludi_v085.providers set
    config=case when p_action='edit_provider' then p_data->'provider' else config end,
    group_id=case when p_action='edit_provider' then (p_data->'provider'->>'groupId')::uuid else group_id end,
    envelope=case when p_action='revoke_provider' then null when p_action='rotate_provider' then p_data->'envelope' else envelope end,
    enabled=false,model_approved=false,zero_charge_verified=false,verified_until=null,verified_reservation_tokens=null,
    revoked=(p_action='revoke_provider'),revision=revision+1
   where id=id_v and revision=rev and not revoked;
   get diagnostics changed=row_count; if changed<>1 then raise exception 'stale revision'; end if;
  elsif p_action='content_save' then
   if rev is null then insert into ludi_v085.content(id,title,body,source) values(id_v,p_data->>'title',p_data->>'text',p_data->>'source');
   else update ludi_v085.content set title=p_data->>'title',body=p_data->>'text',source=p_data->>'source',status='draft',revision=revision+1 where id=id_v and revision=rev and status<>'archived';
    get diagnostics changed=row_count; if changed<>1 then raise exception 'stale revision'; end if;
   end if;
  elsif p_action='content_archive' then
   update ludi_v085.content set status='archived',revision=revision+1 where id=id_v and revision=rev;
   get diagnostics changed=row_count; if changed<>1 then raise exception 'stale revision'; end if;
  end if;
  insert into ludi_v085.audit(actor,action,target) values(p_actor,p_action,id_v);
  return jsonb_build_object('ok',true,'id',id_v);
 end if;
 if not coalesce(m.eligible,false) then raise exception 'forbidden'; end if;
 -- Settlement remains possible even after generation is disabled.
 if p_action='finish' then
  update ludi_v085.requests set status=case when p_data->>'status' in ('ready','quota','no_context','unavailable') then p_data->>'status' else 'unavailable' end where id=(p_data->>'id')::uuid and actor=p_actor and status='running';
  return 'true'::jsonb;
 elsif p_action='settle' then
  select * into a from ludi_v085.attempts where id=(p_data->>'id')::uuid and actor=p_actor and not settled for update;
  if not found then return 'false'::jsonb; end if;
  outcome_v:=p_data->>'status';
  if outcome_v not in ('ready','rate_limited','uncertain','auth_error','rejected','not_configured') or outcome_v is null then outcome_v:='uncertain'; end if;
  -- Missing usage never lowers the reserved estimate; unexpectedly higher usage is charged and disables the model.
  update ludi_v085.attempts set settled=true,outcome=outcome_v,charged=greatest(estimate,coalesce((p_data->>'actualTokens')::integer,estimate)) where id=a.id;
  update ludi_v085.providers set failures=case when outcome_v='ready' then 0 else least(failures+1,1000000) end,
   enabled=enabled and outcome_v not in ('auth_error','not_configured','uncertain') and coalesce((p_data->>'actualTokens')::integer,0)<=a.estimate,
   cooldown_until=case when outcome_v='rate_limited' then greatest(now_v+interval '1 hour',coalesce(to_timestamp((p_data->>'retryAt')::double precision/1000),now_v)) else cooldown_until end where id=a.provider_id;
  if outcome_v='rate_limited' then update ludi_v085.groups set cooldown_until=greatest(coalesce(cooldown_until,now_v),now_v+interval '1 hour',coalesce(to_timestamp((p_data->>'retryAt')::double precision/1000),now_v)) where id=a.group_id; end if;
  return 'true'::jsonb;
 end if;
 if not cfg.generation_enabled then raise exception 'generation disabled'; end if;
 if p_action='begin' then
  -- Bound even requests that do not find context. Idempotent by request UUID.
  if (select count(*) from ludi_v085.requests where actor=p_actor and created_at>now_v-interval '1 minute')>=5 then return '{"accepted":false}'; end if;
  insert into ludi_v085.requests(id,actor) values((p_data->>'id')::uuid,p_actor) on conflict do nothing;
  get diagnostics changed=row_count; return jsonb_build_object('accepted',changed=1);
 elsif p_action='retrieve' then
  -- Only operator-approved public educational text. No personal records or unapproved PDFs.
  return coalesce((select jsonb_agg(to_jsonb(x)) from (select id::text, left(body,900) as text,true as approved from ludi_v085.content where status='approved' and to_tsvector('pg_catalog.simple',title||' '||body) @@ plainto_tsquery('pg_catalog.simple',left(p_data->>'question',300)) order by ts_rank(to_tsvector('pg_catalog.simple',title||' '||body),plainto_tsquery('pg_catalog.simple',left(p_data->>'question',300))) desc,id limit 5)x),'[]');
 elsif p_action='candidates' then
  for row_p in select p.*,g.caps group_caps from ludi_v085.providers p join ludi_v085.groups g on g.id=p.group_id
   where p.enabled and p.model_approved and p.zero_charge_verified and not p.revoked and p.envelope is not null and p.verified_until>now_v and p.verified_reservation_tokens is not null and coalesce(p.cooldown_until,'-infinity')<=now_v and g.enabled and g.verified_until>now_v and coalesce(g.cooldown_until,'-infinity')<=now_v order by (p.config->>'priority')::integer,p.id limit 100
  loop
   scopes:=jsonb_build_object('global',ludi_v085.scope_snapshot('global',p_actor,row_p.group_id,row_p.id,cfg.global_caps,now_v),'session',ludi_v085.scope_snapshot('session',p_actor,row_p.group_id,row_p.id,cfg.session_caps,now_v),'account',ludi_v085.scope_snapshot('account',p_actor,row_p.group_id,row_p.id,row_p.group_caps,now_v),'model',ludi_v085.scope_snapshot('model',p_actor,row_p.group_id,row_p.id,row_p.config,now_v));
   if exists(select 1 from jsonb_each(scopes) where value='null'::jsonb) then continue; end if;
   select count(*) into active_count from ludi_v085.attempts where provider_id=row_p.id and not settled;
   candidates:=candidates||jsonb_build_array(row_p.config||jsonb_build_object('id',row_p.id,'quotaGroupId',row_p.group_id,'revision',row_p.revision,'enabled',true,'zeroChargeVerified',true,'modelApproved',true,'circuitOpen',false,'verifiedReservationTokens',row_p.verified_reservation_tokens,'inFlight',active_count,'usedRequests',scopes->'model'->'counters'->1->'requests','usedTokens',scopes->'model'->'counters'->1->'tokens','usedMinute',scopes->'model'->'counters'->0->'requests','scopes',scopes));
  end loop;
  return jsonb_build_object('providers',candidates,'strategy',cfg.strategy);
 elsif p_action='reserve' then
  if not exists(select 1 from ludi_v085.requests where id=(p_data->>'requestId')::uuid and actor=p_actor and status='running') then return null; end if;
  if (select count(*) from ludi_v085.attempts where request_id=(p_data->>'requestId')::uuid)>=3 then return null; end if;
  q:=public.ludi_server_rpc('candidates',p_actor,'{}');
  select value into c from jsonb_array_elements(q->'providers') where value->>'id'=p_data->>'providerId';
  if c is null or (c->>'revision')::integer<>(p_data->>'revision')::integer or (c->>'inFlight')::integer>=(c->>'maxConcurrent')::integer then return null; end if;
  estimate_v:=(p_data->>'estimate')::integer;
  if estimate_v is null or estimate_v<>(c->>'verifiedReservationTokens')::integer or estimate_v<(c->>'maxOutputTokens')::integer then return null; end if;
  for scopes in select value from jsonb_each(c->'scopes') loop
   for lim in select value from jsonb_array_elements(scopes->'limits') loop
    select value into counter from jsonb_array_elements(scopes->'counters') where value->>'id'=lim->>'id';
    if counter is null or (counter->>'requests')::bigint>=(lim->>'requests')::bigint or (counter->>'tokens')::bigint+estimate_v>(lim->>'tokens')::bigint then return null; end if;
   end loop;
  end loop;
  -- No fallback to another key in a group already rate limited by this request.
  if exists(select 1 from ludi_v085.attempts where request_id=(p_data->>'requestId')::uuid and group_id=(c->>'quotaGroupId')::uuid and outcome='rate_limited') then return null; end if;
  insert into ludi_v085.attempts(request_id,actor,provider_id,group_id,revision,estimate,charged)
   values((p_data->>'requestId')::uuid,p_actor,(c->>'id')::uuid,(c->>'quotaGroupId')::uuid,(c->>'revision')::integer,estimate_v,estimate_v)
   on conflict do nothing returning id into id_v;
  if id_v is null then return null; end if;
  return jsonb_build_object('authorized',true,'id',id_v,'providerId',c->>'id','estimate',estimate_v);
 elsif p_action='claim_secret' then
  select * into a from ludi_v085.attempts where id=(p_data->>'id')::uuid and actor=p_actor and not settled and not claimed for update;
  if not found then return null; end if;
  select p.envelope into q from ludi_v085.providers p join ludi_v085.groups g on g.id=p.group_id where p.id=a.provider_id and p.revision=a.revision and p.enabled and p.model_approved and p.zero_charge_verified and p.verified_until>now_v and g.enabled and g.verified_until>now_v and coalesce(g.cooldown_until,'-infinity')<=now_v;
  if q is null then return null; end if;
  update ludi_v085.attempts set claimed=true where id=a.id;
  return jsonb_build_object('envelope',q);
 end if;
 raise exception 'invalid operation';
end $$;
-- Public catalog projection, called only through the read-only Edge endpoint.
create function public.ludi_video_catalog() returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
  select id,kind,youtube_id,topic,origin,title,channel,description,status
  from ludi_v085.video_library where status='approved' order by topic,title,id limit 200
 ) x
$$;
revoke all on function public.ludi_video_catalog() from public,anon,authenticated;
grant execute on function public.ludi_video_catalog() to service_role;
revoke all on function public.ludi_server_rpc(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.ludi_server_rpc(text,uuid,jsonb) to service_role;
commit;
