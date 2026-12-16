CREATE SCHEMA axiom_saas_private;
REVOKE ALL ON SCHEMA axiom_saas_private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA axiom_saas_private TO authenticated;
CREATE TABLE public.saas_workspaces (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 name text NOT NULL CHECK(char_length(btrim(name)) BETWEEN 1 AND 100), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(id,owner_id));
CREATE INDEX saas_workspace_owner_idx ON public.saas_workspaces(owner_id);
CREATE TABLE public.saas_memberships (
 workspace_id uuid NOT NULL, owner_id uuid NOT NULL, student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 student_name text NOT NULL CHECK(char_length(btrim(student_name)) BETWEEN 1 AND 100), joined_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(workspace_id,student_id), FOREIGN KEY(workspace_id,owner_id) REFERENCES public.saas_workspaces(id,owner_id) ON DELETE CASCADE,
 CHECK(student_id<>owner_id));
CREATE INDEX saas_membership_student_idx ON public.saas_memberships(student_id,workspace_id);
CREATE INDEX saas_membership_owner_idx ON public.saas_memberships(owner_id);
CREATE TABLE axiom_saas_private.invitations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES public.saas_workspaces(id) ON DELETE CASCADE,
 token_hash bytea NOT NULL UNIQUE, created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL,
 used_at timestamptz, revoked_at timestamptz);
CREATE INDEX saas_invitation_workspace_idx ON axiom_saas_private.invitations(workspace_id,created_at DESC);
ALTER TABLE public.saas_workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saas_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE axiom_saas_private.invitations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.saas_workspaces,public.saas_memberships,axiom_saas_private.invitations FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.saas_workspaces,public.saas_memberships TO authenticated;
CREATE POLICY saas_workspace_read ON public.saas_workspaces FOR SELECT TO authenticated USING (owner_id=(SELECT auth.uid()) OR EXISTS(SELECT 1 FROM public.saas_memberships m WHERE m.workspace_id=id AND m.student_id=(SELECT auth.uid())));
CREATE POLICY saas_membership_read ON public.saas_memberships FOR SELECT TO authenticated USING (owner_id=(SELECT auth.uid()) OR student_id=(SELECT auth.uid()));
CREATE FUNCTION axiom_saas_private.require_user() RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid();
BEGIN IF u IS NULL OR NOT EXISTS(SELECT 1 FROM auth.users WHERE id=u AND email_confirmed_at IS NOT NULL AND COALESCE(is_anonymous,false)=false AND (banned_until IS NULL OR banned_until<=now())) THEN RAISE EXCEPTION 'Verified account required' USING ERRCODE='42501'; END IF; RETURN u; END $$;
CREATE FUNCTION axiom_saas_private.create_workspace(p_name text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=axiom_saas_private.require_user(); w uuid;
BEGIN
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,31));
 IF (SELECT count(*) FROM public.saas_workspaces WHERE owner_id=u)>=10 THEN RAISE EXCEPTION 'Workspace quota reached'; END IF;
 INSERT INTO public.saas_workspaces(owner_id,name) VALUES(u,btrim(p_name)) RETURNING id INTO w; RETURN w;
END $$;
CREATE FUNCTION axiom_saas_private.issue_invite(p_workspace uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=axiom_saas_private.require_user(); token text;
BEGIN
 PERFORM 1 FROM public.saas_workspaces WHERE id=p_workspace AND owner_id=u FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 IF (SELECT count(*) FROM axiom_saas_private.invitations WHERE workspace_id=p_workspace AND created_at>now()-interval '24 hours')>=50 THEN RAISE EXCEPTION 'Daily invitation quota reached'; END IF;
 token:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
 INSERT INTO axiom_saas_private.invitations(workspace_id,token_hash,expires_at) VALUES(p_workspace,sha256(convert_to(token,'UTF8')),now()+interval '48 hours');
 RETURN token;
END $$;
CREATE FUNCTION axiom_saas_private.accept_invite(p_token text,p_name text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=axiom_saas_private.require_user(); inv axiom_saas_private.invitations%ROWTYPE; own uuid;
BEGIN
 IF p_token IS NULL OR p_token !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'Invalid invitation'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,32));
 SELECT * INTO inv FROM axiom_saas_private.invitations WHERE token_hash=sha256(convert_to(p_token,'UTF8')) AND used_at IS NULL AND revoked_at IS NULL AND expires_at>now() FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Invalid or expired invitation'; END IF;
 SELECT owner_id INTO own FROM public.saas_workspaces WHERE id=inv.workspace_id FOR UPDATE;
 IF own IS NULL OR own=u THEN RAISE EXCEPTION 'Cannot join own workspace'; END IF;
 IF (SELECT count(*) FROM public.saas_memberships WHERE workspace_id=inv.workspace_id)>=200 OR (SELECT count(*) FROM public.saas_memberships WHERE student_id=u)>=50 THEN RAISE EXCEPTION 'Membership quota reached'; END IF;
 INSERT INTO public.saas_memberships(workspace_id,owner_id,student_id,student_name) VALUES(inv.workspace_id,own,u,btrim(p_name));
 UPDATE axiom_saas_private.invitations SET used_at=now() WHERE id=inv.id;
 RETURN inv.workspace_id;
END $$;
CREATE FUNCTION axiom_saas_private.list_invites(p_workspace uuid) RETURNS TABLE(id uuid,created_at timestamptz,expires_at timestamptz,state text) LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=axiom_saas_private.require_user();
BEGIN IF NOT EXISTS(SELECT 1 FROM public.saas_workspaces w WHERE w.id=p_workspace AND w.owner_id=u) THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
RETURN QUERY SELECT i.id,i.created_at,i.expires_at,CASE WHEN i.used_at IS NOT NULL THEN 'used' WHEN i.revoked_at IS NOT NULL THEN 'revoked' WHEN i.expires_at<=now() THEN 'expired' ELSE 'active' END FROM axiom_saas_private.invitations i WHERE i.workspace_id=p_workspace ORDER BY i.created_at DESC LIMIT 100;
END $$;
CREATE FUNCTION axiom_saas_private.revoke_invite(p_invite uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=axiom_saas_private.require_user();
BEGIN UPDATE axiom_saas_private.invitations i SET revoked_at=now() WHERE i.id=p_invite AND i.used_at IS NULL AND i.revoked_at IS NULL AND i.expires_at>now() AND EXISTS(SELECT 1 FROM public.saas_workspaces w WHERE w.id=i.workspace_id AND w.owner_id=u); RETURN FOUND; END $$;
CREATE FUNCTION axiom_saas_private.remove_member(p_workspace uuid,p_student uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=axiom_saas_private.require_user();
BEGIN DELETE FROM public.saas_memberships WHERE workspace_id=p_workspace AND student_id=p_student AND (owner_id=u OR student_id=u); RETURN FOUND; END $$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA axiom_saas_private FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION axiom_saas_private.create_workspace(text) TO authenticated;
CREATE FUNCTION public.saas_create_workspace(p_name text) RETURNS uuid LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT axiom_saas_private.create_workspace(p_name) $$;
REVOKE ALL ON FUNCTION public.saas_create_workspace(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.saas_create_workspace(text) TO authenticated;
GRANT EXECUTE ON FUNCTION axiom_saas_private.issue_invite(uuid) TO authenticated;
CREATE FUNCTION public.saas_issue_invite(p_workspace uuid) RETURNS text LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT axiom_saas_private.issue_invite(p_workspace) $$;
REVOKE ALL ON FUNCTION public.saas_issue_invite(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.saas_issue_invite(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION axiom_saas_private.accept_invite(text,text) TO authenticated;
CREATE FUNCTION public.saas_accept_invite(p_token text,p_name text) RETURNS uuid LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT axiom_saas_private.accept_invite(p_token,p_name) $$;
REVOKE ALL ON FUNCTION public.saas_accept_invite(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.saas_accept_invite(text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION axiom_saas_private.list_invites(uuid) TO authenticated;
CREATE FUNCTION public.saas_list_invites(p_workspace uuid) RETURNS TABLE(id uuid,created_at timestamptz,expires_at timestamptz,state text) LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT * FROM axiom_saas_private.list_invites(p_workspace) $$;
REVOKE ALL ON FUNCTION public.saas_list_invites(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.saas_list_invites(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION axiom_saas_private.revoke_invite(uuid) TO authenticated;
CREATE FUNCTION public.saas_revoke_invite(p_invite uuid) RETURNS boolean LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT axiom_saas_private.revoke_invite(p_invite) $$;
REVOKE ALL ON FUNCTION public.saas_revoke_invite(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.saas_revoke_invite(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION axiom_saas_private.remove_member(uuid,uuid) TO authenticated;
CREATE FUNCTION public.saas_remove_member(p_workspace uuid,p_student uuid) RETURNS boolean LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT axiom_saas_private.remove_member(p_workspace,p_student) $$;
REVOKE ALL ON FUNCTION public.saas_remove_member(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.saas_remove_member(uuid,uuid) TO authenticated;
