
CREATE POLICY "Anyone can view public-images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'public-images');

CREATE POLICY "Admins can upload public-images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'public-images' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update public-images"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'public-images' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete public-images"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'public-images' AND public.has_role(auth.uid(), 'admin'));
