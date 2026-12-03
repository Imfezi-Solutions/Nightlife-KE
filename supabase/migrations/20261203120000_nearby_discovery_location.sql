alter table public.clubs
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists location_label text;

alter table public.clubs
  add constraint clubs_latitude_range check (latitude is null or latitude between -90 and 90),
  add constraint clubs_longitude_range check (longitude is null or longitude between -180 and 180);

create table if not exists public.nearby_presence (
  user_id uuid primary key references auth.users(id) on delete cascade,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  discoverable boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.nearby_presence enable row level security;
drop policy if exists nearby_presence_select_own on public.nearby_presence;
create policy nearby_presence_select_own on public.nearby_presence for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists nearby_presence_insert_own on public.nearby_presence;
create policy nearby_presence_insert_own on public.nearby_presence for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists nearby_presence_update_own on public.nearby_presence;
create policy nearby_presence_update_own on public.nearby_presence for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists nearby_presence_delete_own on public.nearby_presence;
create policy nearby_presence_delete_own on public.nearby_presence for delete to authenticated using (user_id = (select auth.uid()));

create or replace function public.nearby_scan(
  p_latitude double precision,
  p_longitude double precision,
  p_radius_km double precision default 5,
  p_discoverable boolean default false
) returns jsonb
language plpgsql security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_people jsonb;
  v_clubs jsonb;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if p_latitude is null or p_latitude not between -90 and 90 or p_longitude is null or p_longitude not between -180 and 180 then raise exception 'Invalid coordinates'; end if;
  if p_radius_km is null or p_radius_km not in (1, 5, 10, 25) then raise exception 'Invalid search radius'; end if;
  if p_discoverable then
    insert into public.nearby_presence(user_id, latitude, longitude, discoverable, updated_at)
    values (v_uid, p_latitude, p_longitude, true, now())
    on conflict (user_id) do update set latitude=excluded.latitude, longitude=excluded.longitude, discoverable=true, updated_at=now();
  else
    delete from public.nearby_presence where user_id=v_uid;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'username',p.username,'display_name',coalesce(p.display_name,p.username),'avatar_url',p.avatar_url,'bio',p.bio,'distance_km',round(d.km::numeric,1)) order by d.km),'[]'::jsonb)
  into v_people
  from public.nearby_presence np join public.profiles p on p.id=np.user_id
  cross join lateral (select 6371.0*acos(least(1.0,greatest(-1.0,sin(radians(p_latitude))*sin(radians(np.latitude))+cos(radians(p_latitude))*cos(radians(np.latitude))*cos(radians(np.longitude-p_longitude))))) as km) d
  where np.user_id<>v_uid and np.discoverable=true and np.updated_at>now()-interval '30 minutes' and d.km<=p_radius_km;
  select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'description',c.description,'location_label',c.location_label,'county_name',coalesce(co.name,'Kenya'),'distance_km',round(d.km::numeric,1)) order by d.km),'[]'::jsonb)
  into v_clubs
  from public.clubs c left join public.counties co on co.id=c.county_id
  cross join lateral (select 6371.0*acos(least(1.0,greatest(-1.0,sin(radians(p_latitude))*sin(radians(c.latitude))+cos(radians(p_latitude))*cos(radians(c.latitude))*cos(radians(c.longitude-p_longitude))))) as km) d
  where c.status='active' and c.visibility='public' and c.latitude is not null and c.longitude is not null and d.km<=p_radius_km;
  return jsonb_build_object('people',v_people,'clubs',v_clubs);
end;
$$;

create or replace function public.set_club_location(p_club_id uuid,p_latitude double precision,p_longitude double precision,p_location_label text default null)
returns boolean language plpgsql security definer set search_path=pg_catalog,public,auth as $$
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if p_latitude is null or p_latitude not between -90 and 90 or p_longitude is null or p_longitude not between -180 and 180 then raise exception 'Invalid coordinates'; end if;
 update public.clubs c set latitude=p_latitude,longitude=p_longitude,location_label=nullif(left(trim(coalesce(p_location_label,'')),100),'')
 where c.id=p_club_id and exists(select 1 from public.club_members m where m.club_id=c.id and m.user_id=auth.uid() and m.role='owner');
 if not found then raise exception 'Club owner permission required'; end if;
 return true;
end;
$$;
revoke all on function public.nearby_scan(double precision,double precision,double precision,boolean) from public,anon;
grant execute on function public.nearby_scan(double precision,double precision,double precision,boolean) to authenticated;
revoke all on function public.set_club_location(uuid,double precision,double precision,text) from public,anon;
grant execute on function public.set_club_location(uuid,double precision,double precision,text) to authenticated;
