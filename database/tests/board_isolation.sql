begin;
set local role anon;
do $$
declare
 a text:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
 b text:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
 c text:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
 t jsonb; x jsonb; y jsonb; z jsonb; j jsonb; res jsonb; i jsonb; expected text;
begin
 perform public.desk_board(a,'create','{"title":"Test A"}');
 perform public.desk_board(b,'create','{"title":"Test B"}');
 x:=public.desk_board(a,'pupil','{"title":"test1","note":"private"}');
 y:=public.desk_board(a,'pupil','{"title":"test2"}');
 z:=public.desk_board(b,'pupil','{"title":"test3"}');
 t:=public.desk_board(a,'list','{}');
 if jsonb_array_length(t->'pupils')<>2 or jsonb_array_length(public.desk_board(b,'list','{}')->'pupils')<>1 then raise exception 'isolation failed'; end if;
 select value into i from jsonb_array_elements(t->'sheets') where value->'id'=x->'board';
 perform public.desk_board(a,'share',x||jsonb_build_object('mode','edit','secret',c,'salt',i->'salt'));
 j:=jsonb_build_object('changes',jsonb_build_array(jsonb_build_object('id',gen_random_uuid(),'v',jsonb_build_object('type','triangle'))));
 perform public.desk_board(a,'push',x||j);
 res:=public.desk_board(c,'pull',x);
 if res#>>'{changes,0,v,type}' is distinct from 'triangle' or res::text like '%private%' or res->>'mode'<>'edit' then raise exception 'student view'; end if;
 perform public.desk_board(c,'push',x||jsonb_build_object('changes',jsonb_build_array(jsonb_build_object('id',gen_random_uuid(),'v',jsonb_build_object('type','hexagon')))));
 if public.desk_board(a,'pull',x||'{"after":1}')#>>'{changes,0,v,type}' is distinct from 'hexagon' then raise exception 'sync'; end if;
 for i in select value from jsonb_array_elements(jsonb_build_array(
  jsonb_build_array(c,'list',x),jsonb_build_array(b,'pull',x),jsonb_build_array(a,'push',z||j),jsonb_build_array(c,'pull',y),jsonb_build_array(c,'push',x||j),jsonb_build_array(c,'share',x),jsonb_build_array(b,'archive',x),jsonb_build_array(c,'focus',x))) loop
  begin
   perform public.desk_board(i->>0,i->>1,i->2);
   raise exception 'unauthorized success %',i->>1;
  exception when others then if sqlerrm not in ('denied','protected') then raise; end if;
  end;
 end loop;
 select value into i from jsonb_array_elements(t->'sheets') where value->'id'=x->'board';
 perform public.desk_board(a,'share',x||jsonb_build_object('mode','view','secret',c,'salt',i->'salt'));
 begin perform public.desk_board(c,'push',x||j); raise exception 'readonly failed';
 exception when others then if sqlerrm<>'readonly' then raise; end if; end;
 perform public.desk_board(a,'rotate',x);
 begin perform public.desk_board(c,'pull',x); raise exception 'revocation failed';
 exception when others then if sqlerrm<>'denied' then raise; end if; end;
 if has_table_privilege('anon','axiom_board.pupils','SELECT') then raise exception 'grants'; end if;
end $$;
select 'pass' as result;
rollback;
