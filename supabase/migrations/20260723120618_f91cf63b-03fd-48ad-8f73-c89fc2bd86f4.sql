
CREATE POLICY "read school assets" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'school-assets');
CREATE POLICY "admins upload school assets" ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'school-assets' AND (
    public.is_super_admin(auth.uid()) OR
    public.can_manage_school(auth.uid(), (split_part(name, '/', 1))::uuid)
  )
);
CREATE POLICY "admins update school assets" ON storage.objects FOR UPDATE TO authenticated USING (
  bucket_id = 'school-assets' AND (
    public.is_super_admin(auth.uid()) OR
    public.can_manage_school(auth.uid(), (split_part(name, '/', 1))::uuid)
  )
);
CREATE POLICY "admins delete school assets" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'school-assets' AND (
    public.is_super_admin(auth.uid()) OR
    public.can_manage_school(auth.uid(), (split_part(name, '/', 1))::uuid)
  )
);
