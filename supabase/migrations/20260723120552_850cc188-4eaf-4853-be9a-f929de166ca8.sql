
CREATE POLICY "public read plans" ON public.subscription_plans FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "super_admin manage plans" ON public.subscription_plans FOR ALL TO authenticated USING (public.is_super_admin(auth.uid())) WITH CHECK (public.is_super_admin(auth.uid()));

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
-- is_super_admin / can_manage_school must remain callable by anon+authenticated because RLS policies invoke them.
REVOKE ALL ON FUNCTION public.is_super_admin(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_super_admin(UUID) TO anon, authenticated;
REVOKE ALL ON FUNCTION public.can_manage_school(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_manage_school(UUID, UUID) TO anon, authenticated;
