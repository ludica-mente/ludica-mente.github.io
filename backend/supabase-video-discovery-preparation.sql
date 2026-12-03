-- Optional YouTube discovery; apply only in the dedicated Ludicamente staging database first.
-- Does not publish, enable RLS policies for browser roles, or change the existing editorial RPC.
begin;
create table if not exists ludi_v085.video_exclusions (
  kind text not null,
  youtube_id text not null,
  blocked_at timestamptz not null default now(),
  primary key(kind,youtube_id),
  check ((kind='video' and youtube_id ~ '^[A-Za-z0-9_-]{11}$') or
         (kind='playlist' and youtube_id ~ '^[A-Za-z0-9_-]{12,100}$'))
);
create table if not exists ludi_v085.video_search_limits (
  actor uuid primary key,
  day date not null,
  used integer not null check(used between 1 and 10),
  last_request timestamptz not null
);
alter table ludi_v085.video_exclusions enable row level security;
alter table ludi_v085.video_search_limits enable row level security;
revoke all on ludi_v085.video_exclusions,ludi_v085.video_search_limits from public,anon,authenticated;
grant select,insert,update,delete on ludi_v085.video_exclusions,ludi_v085.video_search_limits to service_role;

create or replace function public.ludi_video_discovery_rpc(p_action text,p_actor uuid,p_data jsonb default '{}')
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  m ludi_v085.members%rowtype;
  t timestamptz := clock_timestamp();
  day_v date := (t at time zone 'America/Los_Angeles')::date;
  k text := p_data->>'kind';
  found_id text := p_data->>'youtubeId';
  v ludi_v085.video_search_limits%rowtype;
  skip_count integer;
begin
  select * into m from ludi_v085.members where user_id=p_actor and active;
  if not coalesce(m.admin,false) and not coalesce('editorial'=any(m.roles),false) then raise exception 'forbidden'; end if;
  if p_action='reserve' then
    perform pg_catalog.pg_advisory_xact_lock(8145096);
    delete from ludi_v085.video_search_limits where day<>day_v;
    select * into v from ludi_v085.video_search_limits where actor=p_actor;
    if coalesce(v.used,0)>=10 or v.last_request > t - interval '4 seconds'
        or (select coalesce(sum(used),0) from ludi_v085.video_search_limits where day=day_v)>=30 then
      return '{"allowed":false}';
    end if;
    insert into ludi_v085.video_search_limits(actor,day,used,last_request) values(p_actor,day_v,1,t)
      on conflict(actor) do update set used=ludi_v085.video_search_limits.used+1,last_request=t;
    return '{"allowed":true}';
  end if;
  if p_action='list' then
    if coalesce(p_data->>'offset','0') !~ '^[0-9]{1,3}$' then raise exception 'invalid offset'; end if;
    skip_count:=coalesce((p_data->>'offset')::integer,0);
    return coalesce((select jsonb_agg(to_jsonb(e)) from (
      select kind,youtube_id,blocked_at from ludi_v085.video_exclusions
      order by blocked_at desc,kind,youtube_id offset skip_count limit 100)e),'[]');
  end if;
  if p_action='filtered' then
    if k is null or k not in ('video','playlist') or coalesce(jsonb_typeof(p_data->'ids'),'')<>'array'
      or jsonb_array_length(p_data->'ids')>20 then raise exception 'invalid filter'; end if;
    return coalesce((select jsonb_agg(x.id) from jsonb_array_elements_text(p_data->'ids') x(id)
      where exists (select 1 from ludi_v085.video_library a where a.kind=k and a.youtube_id=x.id)
         or exists (select 1 from ludi_v085.video_exclusions a where a.kind=k and a.youtube_id=x.id)),'[]');
  end if;
  if not coalesce((k='video' and found_id ~ '^[A-Za-z0-9_-]{11}$') or
        (k='playlist' and found_id ~ '^[A-Za-z0-9_-]{12,100}$'),false) then raise exception 'invalid id'; end if;
  if p_action='add' then
    perform pg_catalog.pg_advisory_xact_lock(8145096);
    if (select count(*) from ludi_v085.video_exclusions)>=1000
       and not exists(select 1 from ludi_v085.video_exclusions a where a.kind=k and a.youtube_id=found_id)
       then raise exception 'exclusion capacity'; end if;
    insert into ludi_v085.video_exclusions(kind,youtube_id) values(k,found_id) on conflict do nothing;
    return '{"ok":true}';
  end if;
  if p_action='restore' then
    delete from ludi_v085.video_exclusions a where a.kind=k and a.youtube_id=found_id;
    return '{"ok":true}';
  end if;
  raise exception 'invalid discovery operation';
end;
$$;
revoke all on function public.ludi_video_discovery_rpc(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.ludi_video_discovery_rpc(text,uuid,jsonb) to service_role;
commit;
