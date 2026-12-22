-- Future authorized rollback only. Preserve all data and all sheet protections.
begin;
revoke execute on function public.op2_grimoire_read(uuid,text,text,integer,integer,text,integer,integer),
 cris_private.op2_grimoire_read(uuid,text,text,integer,integer,text,integer,integer),
 public.op2_grimoire_authorize(uuid,text,text,boolean,text),
 cris_private.op2_grimoire_authorize(uuid,text,text,boolean,text) from authenticated;
notify pgrst, 'reload schema';
commit;
