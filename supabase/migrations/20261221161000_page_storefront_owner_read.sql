DROP POLICY IF EXISTS page_storefront_owner_read ON public.page_storefronts;
CREATE POLICY page_storefront_owner_read ON public.page_storefronts FOR SELECT TO authenticated
 USING(EXISTS(SELECT 1 FROM public.pages p WHERE p.id=page_id AND p.archived_at IS NULL
   AND (p.owner_user_id=auth.uid() OR public.has_active_page_role(p.id,ARRAY['owner','admin']))));