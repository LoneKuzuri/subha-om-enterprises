DROP POLICY IF EXISTS "Public can view active gallery images" ON public.gallery_images;
CREATE POLICY "Anon can view active gallery images"
ON public.gallery_images FOR SELECT
TO anon
USING (active = true);
CREATE POLICY "Signed-in can view gallery images"
ON public.gallery_images FOR SELECT
TO authenticated
USING (active = true OR public.has_role(auth.uid(), 'admin'::app_role));