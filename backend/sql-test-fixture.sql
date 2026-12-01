-- Isolated disposable PostgreSQL only. Never run against hosted project.
\set ON_ERROR_STOP on
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users(id uuid primary key);
insert into auth.users values('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');
\ir supabase-install-v085.sql
\ir supabase-guardian-v086.sql
insert into ludi_v085.members(user_id,admin,eligible) values('11111111-1111-4111-8111-111111111111',true,true);
do $$ begin
 if has_function_privilege('anon','public.ludi_server_rpc(text,uuid,jsonb)','EXECUTE') or has_function_privilege('authenticated','public.ludi_server_rpc(text,uuid,jsonb)','EXECUTE') then raise exception 'RPC exposed'; end if;
 if has_table_privilege('authenticated','ludi_v085.providers','SELECT') then raise exception 'provider exposed'; end if;
 if not has_function_privilege('service_role','public.ludi_server_rpc(text,uuid,jsonb)','EXECUTE') then raise exception 'server lacks access'; end if;
end $$;
set role service_role;
do $$
declare u uuid:='11111111-1111-4111-8111-111111111111'; other uuid:='22222222-2222-4222-8222-222222222222'; g uuid:='33333333-3333-4333-8333-333333333333'; p uuid:='44444444-4444-4444-8444-444444444444'; r uuid:='55555555-5555-4555-8555-555555555555'; r2 uuid:='66666666-6666-4666-8666-666666666666';
 caps jsonb:='{"minuteRequests":1,"minuteTokens":1000,"dailyRequests":10,"dailyTokens":10000,"monthlyRequests":20,"monthlyTokens":20000}'; cfg jsonb; a jsonb; v jsonb;
begin
 if (public.ludi_server_rpc('access',other)->>'admin')::boolean then raise exception 'unauthorized admin'; end if;
 begin perform public.ludi_server_rpc('providers',other); raise exception 'expected denial'; exception when others then if sqlerrm='expected denial' then raise; end if; end;
 perform public.ludi_server_rpc('create_group',u,jsonb_build_object('id',g,'label','Fixture','caps',caps));
 cfg:=caps||jsonb_build_object('groupId',g,'family','gemini','label','Fixture','model','fixture','maxOutputTokens',128,'maxConcurrent',1,'priority',1);
 perform public.ludi_server_rpc('create_provider',u,jsonb_build_object('id',p,'provider',cfg,'envelope',jsonb_build_object('fixture','encrypted')));
 v:=public.ludi_server_rpc('providers',u);
 if v::text like '%encrypted%' or (v->'providers'->0->>'enabled')::boolean then raise exception 'secret exposed or enabled'; end if;
 -- Simulated operator approval; fixture only.
 update ludi_v085.settings set generation_enabled=true,global_caps=caps,session_caps=caps;
 update ludi_v085.groups set enabled=true,verified_until=now()+interval '1 day' where id=g;
 update ludi_v085.providers set enabled=true,model_approved=true,zero_charge_verified=true,verified_until=now()+interval '1 day',verified_reservation_tokens=500 where id=p;
 if jsonb_array_length(public.ludi_server_rpc('candidates',u)->'providers')<>1 then raise exception 'candidate missing'; end if;
 if not (public.ludi_server_rpc('begin',u,jsonb_build_object('id',r))->>'accepted')::boolean then raise exception 'begin'; end if;
 if (public.ludi_server_rpc('begin',u,jsonb_build_object('id',r))->>'accepted')::boolean then raise exception 'duplicate'; end if;
 a:=public.ludi_server_rpc('reserve',u,jsonb_build_object('requestId',r,'providerId',p,'revision',1,'estimate',500));
 if not coalesce((a->>'authorized')::boolean,false) then raise exception 'reserve'; end if;
 if public.ludi_server_rpc('claim_secret',u,jsonb_build_object('id',a->>'id'))->'envelope' is null then raise exception 'claim'; end if;
 if public.ludi_server_rpc('claim_secret',u,jsonb_build_object('id',a->>'id')) is not null then raise exception 'repeated secret claim'; end if;
 if public.ludi_server_rpc('settle',u,jsonb_build_object('id',a->>'id','status','ready','actualTokens',100))<>'true'::jsonb then raise exception 'settle'; end if;
 if public.ludi_server_rpc('settle',u,jsonb_build_object('id',a->>'id','status','ready','actualTokens',100))<>'false'::jsonb then raise exception 'repeat settle'; end if;
 perform public.ludi_server_rpc('begin',u,jsonb_build_object('id',r2));
 if public.ludi_server_rpc('reserve',u,jsonb_build_object('requestId',r2,'providerId',p,'revision',1,'estimate',500)) is not null then raise exception 'quota bypass'; end if;
 if (public.ludi_server_rpc('monitor',u)->>'reservedTokensToday')::integer<>500 then raise exception 'reservation accounting'; end if;
end $$;
reset role;

set role service_role;
do $$
declare u uuid:='11111111-1111-4111-8111-111111111111'; other uuid:='22222222-2222-4222-8222-222222222222'; c uuid:='77777777-7777-4777-8777-777777777777'; e uuid:='88888888-8888-4888-8888-888888888888'; b jsonb;
begin
 b:=jsonb_build_object('kind','courses','id',c,'title','Curso de teste','values',jsonb_build_object('hours','10','audience','Adultos','criteria','Concluir'));
 perform public.ludi_server_rpc('module_save',u,b);
 if jsonb_array_length(public.ludi_server_rpc('module_list',u,'{"kind":"courses"}'))<>1 then raise exception 'module missing'; end if;
 begin perform public.ludi_server_rpc('module_list',other,'{"kind":"courses"}');raise exception 'expected denial';exception when others then if sqlerrm='expected denial' then raise;end if;end;
 perform public.ludi_server_rpc('module_state',u,jsonb_build_object('kind','courses','id',c,'revision',1,'status','active'));
 perform public.ludi_server_rpc('module_save',u,jsonb_build_object('kind','enrollments','id',e,'title','Matrícula de teste','values',jsonb_build_object('course',c,'participant','TEST-001','date','2026-11-30')));
 begin perform public.ludi_server_rpc('module_state',u,jsonb_build_object('kind','courses','id',c,'revision',1,'status','archived'));raise exception 'expected stale';exception when others then if sqlerrm='expected stale' then raise;end if;end;
 begin perform public.ludi_server_rpc('module_state',u,jsonb_build_object('kind','courses','id',c,'revision',2,'status','archived'));raise exception 'expected dependency denial';exception when others then if sqlerrm='expected dependency denial' then raise;end if;end;
 if has_table_privilege('authenticated','ludi_v085.admin_records','SELECT') then raise exception 'private records exposed';end if;
end $$;
reset role;

set role service_role;
do $$
declare u uuid:='11111111-1111-4111-8111-111111111111'; other uuid:='22222222-2222-4222-8222-222222222222'; e uuid:='88888888-8888-4888-8888-888888888888'; a uuid:='99999999-9999-4999-8999-999999999999'; c uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'; m uuid:='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'; txt uuid:='cccccccc-cccc-4ccc-8ccc-cccccccccccc'; issued uuid; upload_id uuid;
begin
 insert into ludi_v085.members(user_id,roles) values(other,array['reports']);
 if (public.ludi_server_rpc('report',other)->>'members')::integer<>2 then raise exception 'delegated report';end if;
 begin perform public.ludi_server_rpc('certificate_list',other);raise exception 'expected denial';exception when others then if sqlerrm='expected denial' then raise;end if;end;
 perform public.ludi_server_rpc('roles_set',u,jsonb_build_object('id',other,'roles',jsonb_build_array('certificates')));
 perform public.ludi_server_rpc('module_state',u,jsonb_build_object('kind','enrollments','id',e,'revision',1,'status','active'));
 perform public.ludi_server_rpc('module_save',u,jsonb_build_object('kind','assessments','id',a,'title','Avaliação fixture','values',jsonb_build_object('enrollment',e,'result','Aprovado','date','2026-11-30')));
 perform public.ludi_server_rpc('module_state',u,jsonb_build_object('kind','assessments','id',a,'revision',1,'status','active'));
 perform public.ludi_server_rpc('module_save',u,jsonb_build_object('kind','certificates','id',c,'title','Certificado fixture','values',jsonb_build_object('assessment',a,'date','2026-11-30')));
 perform public.ludi_server_rpc('module_state',u,jsonb_build_object('kind','certificates','id',c,'revision',1,'status','active'));
 issued:=(public.ludi_server_rpc('certificate_issue',other,jsonb_build_object('id',c,'revision',2))->>'id')::uuid;
 if not (public.ludi_server_rpc('certificate_verify',other,jsonb_build_object('id',issued))->>'valid')::boolean then raise exception 'certificate invalid';end if;
 begin perform public.ludi_server_rpc('certificate_issue',other,jsonb_build_object('id',c,'revision',2));raise exception 'expected duplicate';exception when others then if sqlerrm='expected duplicate' then raise;end if;end;
 perform public.ludi_server_rpc('certificate_revoke',u,jsonb_build_object('id',issued,'reason','Fixture'));
 if (public.ludi_server_rpc('certificate_verify',other,jsonb_build_object('id',issued))->>'valid')::boolean then raise exception 'revocation failed';end if;
 perform public.ludi_server_rpc('content_save',u,jsonb_build_object('id',txt,'title','Fixture','text','Texto de teste','source','Fixture'));
 perform public.ludi_server_rpc('editorial_approve',u,jsonb_build_object('id',txt,'revision',1,'evidence','Fixture'));
 if not exists(select 1 from ludi_v085.content where id=txt and status='approved') then raise exception 'review failed';end if;
 perform public.ludi_server_rpc('editorial_withdraw',u,jsonb_build_object('id',txt,'revision',2,'evidence','Fixture'));
 perform public.ludi_server_rpc('module_save',u,jsonb_build_object('kind','materials','id',m,'title','Fixture PDF','values',jsonb_build_object('format','PDF','reference','Fixture','rights','Pendente','review','Pendente')));
 upload_id:=(public.ludi_server_rpc('file_prepare',u,jsonb_build_object('id',m,'revision',1,'bytes',20,'hash',repeat('a',64)))->>'id')::uuid;
 perform public.ludi_server_rpc('file_complete',u,jsonb_build_object('id',upload_id));
 if not exists(select 1 from ludi_v085.private_files where id=upload_id and state='stored') then raise exception 'file state';end if;
 begin perform public.ludi_server_rpc('file_approve',u,jsonb_build_object('id',upload_id,'sha256',repeat('a',64),'evidence','Fixture'));raise exception 'expected review rejection';exception when others then if sqlerrm='expected review rejection' then raise;end if;end;
 if jsonb_array_length(public.ludi_server_rpc('release_manifest',u))<>0 then raise exception 'unreviewed released';end if;
 perform public.ludi_server_rpc('ai_disable',u);
 if (public.ludi_server_rpc('access',u)->>'generationEnabled')::boolean then raise exception 'shutdown';end if;
 if has_table_privilege('authenticated','ludi_v085.issued_certificates','SELECT') then raise exception 'certificate exposure';end if;
end $$;
reset role;

set role service_role;
do $$
declare u uuid:='11111111-1111-4111-8111-111111111111'; v uuid:='dddddddd-dddd-4ddd-8ddd-dddddddddddd'; b jsonb;
begin
 b:=jsonb_build_object('id',v,'kind','playlist','youtubeId','PL_test_fixture_only_123','topic','tea-suporte-1','origin','curated','title','Fixture','channel','Fixture','description','Fixture');
 perform public.ludi_server_rpc('video_save',u,b);
 if jsonb_array_length(public.ludi_video_catalog())<>0 then raise exception 'draft exposed';end if;
 perform public.ludi_server_rpc('video_approve',u,jsonb_build_object('id',v,'revision',1,'evidence','Fixture review'));
 if jsonb_array_length(public.ludi_video_catalog())<>1 or (public.ludi_video_catalog()->0 ? 'review_evidence') then raise exception 'invalid projection';end if;
 perform public.ludi_server_rpc('video_save',u,b||jsonb_build_object('revision',2,'title','Revised'));
 if jsonb_array_length(public.ludi_video_catalog())<>0 then raise exception 'changed video exposed';end if;
 perform public.ludi_server_rpc('video_approve',u,jsonb_build_object('id',v,'revision',3,'evidence','New review'));
 perform public.ludi_server_rpc('video_archive',u,jsonb_build_object('id',v,'revision',4));
 if jsonb_array_length(public.ludi_video_catalog())<>0 then raise exception 'archived video exposed';end if;
 if has_function_privilege('anon','public.ludi_video_catalog()','EXECUTE') or has_table_privilege('authenticated','ludi_v085.video_library','SELECT') then raise exception 'direct access';end if;
end $$;
reset role;

-- Guardian: fixed scope, protected queue, dedupe and decisions, independent of external AI.
reset role;
do $$ begin
 if has_function_privilege('anon','public.ludi_gap_rpc(text,uuid,jsonb)','EXECUTE') or has_function_privilege('authenticated','public.ludi_gap_rpc(text,uuid,jsonb)','EXECUTE') then raise exception 'gap RPC exposed'; end if;
 if has_table_privilege('authenticated','ludi_v085.content_gaps','SELECT') or has_table_privilege('anon','ludi_v085.gap_daily','SELECT') then raise exception 'gap table exposed'; end if;
end $$;
set role service_role;
do $$
declare u uuid:='11111111-1111-4111-8111-111111111111'; q jsonb; s jsonb; caps jsonb:='{"minuteRequests":8,"minuteTokens":8000,"dailyRequests":12,"dailyTokens":12000,"monthlyRequests":100,"monthlyTokens":100000}';
begin
 q:=ludi_v085.scope_snapshot('user-account',u,null,null,caps,clock_timestamp());
 if (q->'limits'->0->>'requests')::integer<>1 or (q->'limits'->1->>'requests')::integer<>3 or (q->'limits'->1->>'tokens')::integer<>3000 then raise exception 'fair share'; end if;
 if ludi_v085.scope_snapshot('user-model',u,null,null,jsonb_set(caps,'{dailyRequests}','1'),clock_timestamp()) is not null then raise exception 'unit quota bypass'; end if;
 q:=public.ludi_gap_rpc('submit',u,'{"topic":"rotina","reason":"missing"}'); if not (q->>'ok')::boolean then raise exception 'gap submit'; end if;
 q:=public.ludi_gap_rpc('submit',u,'{"topic":"rotina","reason":"missing"}'); if not (q->>'duplicate')::boolean then raise exception 'gap dedupe'; end if;
 q:=public.ludi_gap_rpc('submit',u,'{"topic":"rotina","reason":"claimed"}');
 q:=public.ludi_gap_rpc('list',u,'{}');select value into s from jsonb_array_elements(q) where value->>'topic'='rotina';
 if (s->>'missing_count')::integer<>1 or (s->>'claimed_count')::integer<>1 then raise exception 'gap counters'; end if;
 q:=public.ludi_gap_rpc('review',u,'{"topic":"rotina","decision":"approved","revision":1}'); if not (q->>'ok')::boolean then raise exception 'gap approval'; end if;
 q:=public.ludi_gap_rpc('submit',u,'{"topic":"sono","reason":"claimed"}');
 q:=public.ludi_gap_rpc('review',u,'{"topic":"sono","decision":"rejected","revision":1}');if not (q->>'ok')::boolean then raise exception 'gap rejection'; end if;
end $$;
reset role;
