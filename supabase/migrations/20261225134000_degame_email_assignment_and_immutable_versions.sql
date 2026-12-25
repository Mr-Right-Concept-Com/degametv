-- Keep immutable published snapshots and bind all Auth action routes to the shared registry.
insert into public.email_event_assignments(event_key,template_id,is_enabled)
select x.event_key,t.id,true from (values
('auth.verify_email','degame-verify-email'),('auth.magiclink','degame-verify-email'),('auth.email_change','degame-verify-email')
) x(event_key,slug) join public.email_templates t on t.slug=x.slug
on conflict(event_key) do update set template_id=excluded.template_id,is_enabled=true,updated_at=now();
drop policy if exists email_admin_all on public.email_template_versions;
drop policy if exists email_versions_admin_read on public.email_template_versions;
drop policy if exists email_versions_admin_insert on public.email_template_versions;
create policy email_versions_admin_read on public.email_template_versions for select to authenticated using (exists(select 1 from public.user_roles ur where ur.user_id=(select auth.uid()) and ur.role='super_admin'));
create policy email_versions_admin_insert on public.email_template_versions for insert to authenticated with check (exists(select 1 from public.user_roles ur where ur.user_id=(select auth.uid()) and ur.role='super_admin'));
revoke update,delete on public.email_template_versions from authenticated;