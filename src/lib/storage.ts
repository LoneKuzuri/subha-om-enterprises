import { supabase } from "@/integrations/supabase/client";

export const IMAGE_BUCKET = "public-images";

export function publicImageUrl(path: string): string {
  const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/** Extract the object path if the URL points at our own storage bucket. */
export function storagePathFromUrl(url: string): string | null {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${IMAGE_BUCKET}/`;
  const alt = `/storage/v1/object/${IMAGE_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx >= 0) return decodeURIComponent(url.slice(idx + marker.length).split("?")[0]);
  const idx2 = url.indexOf(alt);
  if (idx2 >= 0) return decodeURIComponent(url.slice(idx2 + alt.length).split("?")[0]);
  return null;
}

/**
 * The bucket is private, so `/object/public/...` URLs 404.
 * Convert stored bucket URLs into short-lived signed URLs; leave external URLs untouched.
 */
export async function resolveImageUrl(url: string): Promise<string> {
  const path = storagePathFromUrl(url);
  if (!path) return url;
  const { data, error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .createSignedUrl(path, 60 * 60);
  if (error || !data?.signedUrl) return url;
  return data.signedUrl;
}


export async function uploadPublicImage(file: File, folder: string): Promise<string> {
  const ext = file.name.split(".").pop() || "jpg";
  const name = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(IMAGE_BUCKET).upload(name, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type,
  });
  if (error) throw error;
  return publicImageUrl(name);
}
