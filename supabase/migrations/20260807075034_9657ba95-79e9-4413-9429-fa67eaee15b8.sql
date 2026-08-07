DROP POLICY IF EXISTS "Public can view active gallery images" ON public.gallery_images;
CREATE POLICY "Public can view active gallery images"
ON public.gallery_images FOR SELECT
TO anon, authenticated
USING (active = true OR (auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin'::app_role)));
GRANT SELECT ON public.gallery_images TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gallery_images TO authenticated;
GRANT ALL ON public.gallery_images TO service_role;