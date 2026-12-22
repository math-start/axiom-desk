-- Separate capability-based access for email-free boards. Never store raw keys.
create schema axiom_board;
revoke all on schema axiom_board from public, anon, authenticated;
create table axiom_board.desks (
 id uuid primary key default gen_random_uuid(), keyhash bytea unique not null,
 title text not null check(length(trim(title)) between 1 and 60), created timestamptz not null default now()
);
create table axiom_board.pupils (
 id uuid primary key default gen_random_uuid(), desk uuid not null references axiom_board.desks on delete cascade,
 title text not null check(length(trim(title)) between 1 and 60),
 info text not null default '' check(length(info)<=100), note text not null default '' check(length(note)<=2000),
 lesson text not null default '' check(length(lesson)<=30), archived boolean not null default false
);
create index pupil_desk on axiom_board.pupils(desk);
create table axiom_board.sheets (
 id uuid primary key default gen_random_uuid(), pupil uuid not null references axiom_board.pupils on delete cascade,
 title text not null check(length(trim(title)) between 1 and 80), updated timestamptz not null default now(),
 access text not null default 'off' check(access in ('off','view','edit')), salt uuid not null default gen_random_uuid(), keyhash bytea,
 rev bigint not null default 0, items int not null default 0, bytes bigint not null default 0,
 focus jsonb, homework text not null default '' check(length(homework)<=2000)
);
create index sheet_pupil on axiom_board.sheets(pupil);
create table axiom_board.marks (
 sheet uuid not null references axiom_board.sheets on delete cascade, id uuid not null,
 rev bigint not null, position bigint generated always as identity, teacher boolean not null, val jsonb,
 primary key(sheet,id)
);
create index mark_delta on axiom_board.marks(sheet,rev);
alter table axiom_board.desks enable row level security;
alter table axiom_board.pupils enable row level security;
alter table axiom_board.sheets enable row level security;
alter table axiom_board.marks enable row level security;
revoke all on all tables in schema axiom_board from public,anon,authenticated;

create function axiom_board.handle(k text, op text, p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 h bytea; d axiom_board.desks; u axiom_board.pupils; b axiom_board.sheets;
 owned boolean; it jsonb; m axiom_board.marks; v jsonb; r jsonb; after_rev bigint;
begin
 if k is null or k !~ '^[a-f0-9]{64}$' or p is null or jsonb_typeof(p)<>'object' or octet_length(p::text)>1050000 then raise exception 'invalid'; end if;
 h:=sha256(convert_to(k,'UTF8'));
 if op='create' then
  perform pg_advisory_xact_lock(82734111);
  if (select count(*) from axiom_board.desks where created>now()-interval '1 day')>=25 or (select count(*) from axiom_board.desks)>=250 then raise exception 'quota'; end if;
  insert into axiom_board.desks(keyhash,title) values(h,trim(p->>'title')) returning * into d;
  return jsonb_build_object('id',d.id);
 end if;
 select * into d from axiom_board.desks where keyhash=h;
 if op in ('list','pupil','archive','sheet','rename','share','rotate','key') then
  if d.id is null then raise exception 'denied'; end if;
  if op='list' then
   return jsonb_build_object('title',d.title,
    'pupils',coalesce((select jsonb_agg(to_jsonb(a)-'desk' order by a.title) from axiom_board.pupils a where a.desk=d.id),'[]'),
    'sheets',coalesce((select jsonb_agg(to_jsonb(s)-'keyhash' order by s.updated desc) from axiom_board.sheets s join axiom_board.pupils a on s.pupil=a.id where a.desk=d.id),'[]'));
  end if;
  perform 1 from axiom_board.desks where id=d.id and keyhash=h for update;
  if not found then raise exception 'denied'; end if;
  if op='key' then
   if coalesce(p->>'next','') !~ '^[0-9a-f]{64}$' then raise exception 'invalid'; end if;
   update axiom_board.desks set keyhash=sha256(convert_to(p->>'next','UTF8')) where id=d.id;
   update axiom_board.sheets set access='off',salt=gen_random_uuid(),keyhash=null where pupil in (select id from axiom_board.pupils where desk=d.id);
   return '{}'::jsonb;
  end if;
  if op='pupil' and p->>'pupil' is null then
   if (select count(*) from axiom_board.pupils where desk=d.id)>=200 then raise exception 'quota'; end if;
   insert into axiom_board.pupils(desk,title) values(d.id,p->>'title') returning * into u;
   insert into axiom_board.sheets(pupil,title) values(u.id,'Первая доска') returning * into b;
  else
   select * into u from axiom_board.pupils where id=(p->>'pupil')::uuid and desk=d.id for update;
   if not found then raise exception 'denied'; end if;
  end if;
  if op='pupil' then
   update axiom_board.pupils set title=trim(p->>'title'),info=coalesce(p->>'info',''),note=coalesce(p->>'note',''),lesson=coalesce(p->>'lesson','') where id=u.id;
  elsif op='archive' then
   update axiom_board.pupils set archived=not archived where id=u.id;
   update axiom_board.sheets set access='off',salt=gen_random_uuid(),keyhash=null where pupil=u.id;
  elsif op='sheet' then
   if (select count(*) from axiom_board.sheets where pupil=u.id)>=100 then raise exception 'quota'; end if;
   insert into axiom_board.sheets(pupil,title) values(u.id,p->>'title') returning * into b;
  else
   select * into b from axiom_board.sheets where id=(p->>'board')::uuid and pupil=u.id for update;
   if not found or u.archived then raise exception 'denied'; end if;
   if op='rename' then
    update axiom_board.sheets set title=trim(p->>'title'),homework=coalesce(p->>'homework','') where id=b.id;
   elsif op='rotate' then
    update axiom_board.sheets set access='off',salt=gen_random_uuid(),keyhash=null where id=b.id;
   elsif op='share' then
    if coalesce(p->>'secret','') !~ '^[0-9a-f]{64}$' or (p->>'salt')::uuid is distinct from b.salt then raise exception 'invalid'; end if;
    update axiom_board.sheets set access=p->>'mode', keyhash=sha256(convert_to(p->>'secret','UTF8')) where id=b.id;
   end if;
  end if;
  return jsonb_build_object('pupil',u.id,'board',b.id);
 end if;
 if op not in ('pull','push','focus') or op is null then raise exception 'invalid'; end if;
 if op='pull' then
  select * into b from axiom_board.sheets where id=(p->>'board')::uuid;
 else
  select * into b from axiom_board.sheets where id=(p->>'board')::uuid for update;
 end if;
 if b.id is null then raise exception 'denied'; end if;
 select * into u from axiom_board.pupils where id=b.pupil;
 owned:=d.id is not null and d.id=u.desk;
 if u.archived or (not owned and (b.access='off' or b.keyhash is distinct from h)) then raise exception 'denied'; end if;
 if op='focus' then
  if not owned or octet_length(p::text)>512 then raise exception 'denied'; end if;
  update axiom_board.sheets set focus=p->'focus' where id=b.id;
  return '{}'::jsonb;
 end if;
 if op='push' then
  if not owned and b.access<>'edit' then raise exception 'readonly'; end if;
  if jsonb_typeof(p->'changes') is distinct from 'array' or jsonb_array_length(p->'changes') not between 1 and 100 then raise exception 'invalid'; end if;
  for it in select value from jsonb_array_elements(p->'changes') loop
   select * into m from axiom_board.marks where sheet=b.id and id=(it->>'id')::uuid;
   if m.teacher and not owned then raise exception 'protected'; end if;
   if m.id is null then b.items:=b.items+1; end if;
   v:=nullif(it->'v','null'::jsonb);
   if v is not null and (jsonb_typeof(v)<>'object' or octet_length(v::text)>800000) then raise exception 'invalid'; end if;
   b.bytes:=b.bytes+coalesce(octet_length(v::text),0)-coalesce(octet_length(m.val::text),0);
   if b.items>30000 or b.bytes>24000000 then raise exception 'quota'; end if;
   b.rev:=b.rev+1;
   insert into axiom_board.marks(sheet,id,rev,teacher,val) values(b.id,(it->>'id')::uuid,b.rev,coalesce(m.teacher,owned),v)
    on conflict(sheet,id) do update set val=excluded.val,rev=excluded.rev;
  end loop;
  update axiom_board.sheets set rev=b.rev,items=b.items,bytes=b.bytes,updated=now() where id=b.id;
  return jsonb_build_object('rev',b.rev);
 end if;
 after_rev:=greatest(0,(p->>'after')::bigint);
 select coalesce(jsonb_agg(x order by x.rev),'[]'::jsonb) into r from (
  select a.id,a.val as v,a.teacher,a.position as pos,a.rev from axiom_board.marks a
  where a.sheet=b.id and a.rev>after_rev and a.rev<=b.rev and (after_rev>0 or a.val is not null)
  order by a.rev limit 120
 ) x;
 return jsonb_build_object('title',b.title,'mode',case when owned then 'teacher' else b.access end,
  'homework',b.homework,'focus',b.focus,'changes',r,'rev',case when jsonb_array_length(r)=120 then (r->119->>'rev')::bigint else b.rev end,'end',b.rev);
end $$;
revoke all on function axiom_board.handle(text,text,jsonb) from public,anon,authenticated;
grant usage on schema axiom_board to anon;
grant execute on function axiom_board.handle(text,text,jsonb) to anon;
create or replace function public.desk_board(k text,op text,p jsonb) returns jsonb language sql security invoker set search_path=''
as $$ select case when op='check' then jsonb_build_object('online',has_function_privilege(current_user,'axiom_board.handle(text,text,jsonb)','execute') and has_schema_privilege(current_user,'axiom_board','usage')) else axiom_board.handle(k,op,p) end $$;
revoke all on function public.desk_board(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.desk_board(text,text,jsonb) to anon;
notify pgrst,'reload schema';
