
CREATE POLICY "platform_assets_super_admin_all" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'platform-assets' AND public.is_super_admin(auth.uid()))
  WITH CHECK (bucket_id = 'platform-assets' AND public.is_super_admin(auth.uid()));
