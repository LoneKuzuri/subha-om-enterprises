import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { uploadPublicImage } from "@/lib/storage";
import { StorageImage } from "@/components/storage-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Trash2, Upload } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/gallery")({
  component: AdminGallery,
});

type GalleryImage = {
  id: string;
  image_url: string;
  caption: string | null;
  caption_ne: string | null;
  sort_order: number;
  active: boolean;
};

function AdminGallery() {
  const qc = useQueryClient();
  const [imageUrl, setImageUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [captionNe, setCaptionNe] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [uploading, setUploading] = useState(false);

  const { data: images, isLoading } = useQuery({
    queryKey: ["admin-gallery"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("gallery_images")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as GalleryImage[];
    },
  });

  const addMut = useMutation({
    mutationFn: async () => {
      if (!imageUrl.trim()) throw new Error("Image URL is required");
      const { error } = await supabase.from("gallery_images").insert({
        image_url: imageUrl.trim(),
        caption: caption.trim() || null,
        caption_ne: captionNe.trim() || null,
        sort_order: sortOrder,
        active: true,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Image added");
      setImageUrl("");
      setCaption("");
      setCaptionNe("");
      setSortOrder(0);
      qc.invalidateQueries({ queryKey: ["admin-gallery"] });
      qc.invalidateQueries({ queryKey: ["home-gallery"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMut = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<GalleryImage> }) => {
      const { error } = await supabase.from("gallery_images").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-gallery"] });
      qc.invalidateQueries({ queryKey: ["home-gallery"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("gallery_images").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Image removed");
      qc.invalidateQueries({ queryKey: ["admin-gallery"] });
      qc.invalidateQueries({ queryKey: ["home-gallery"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  async function handleFile(file: File) {
    setUploading(true);
    try {
      const url = await uploadPublicImage(file, "gallery");
      setImageUrl(url);
      toast.success("Uploaded — click 'Add' to save");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Gallery</h1>
        <p className="text-sm text-muted-foreground">Photos posted here appear on the home page.</p>
      </div>

      <Card className="p-5 space-y-4">
        <div className="font-semibold">Add an image</div>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Upload file</Label>
              <Input
                type="file"
                accept="image/*"
                disabled={uploading}
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              />
              {uploading && (
                <div className="text-xs text-muted-foreground flex items-center gap-1">
                  <Loader2 className="size-3 animate-spin" /> Uploading…
                </div>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Or paste image URL</Label>
              <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://..." />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Caption (English)</Label>
                <Input value={caption} onChange={(e) => setCaption(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Caption (नेपाली)</Label>
                <Input value={captionNe} onChange={(e) => setCaptionNe(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5 max-w-32">
              <Label>Sort order</Label>
              <Input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value) || 0)} />
            </div>
            <Button onClick={() => addMut.mutate()} disabled={addMut.isPending || !imageUrl.trim()}>
              {addMut.isPending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Upload className="mr-2 size-4" />}
              Add to gallery
            </Button>
          </div>
          <div>
            <Label>Preview</Label>
            <div className="mt-1.5 aspect-square rounded-lg border bg-muted overflow-hidden grid place-items-center">
              {imageUrl ? (
                <StorageImage src={imageUrl} alt="preview" className="w-full h-full object-cover" />
              ) : (
                <span className="text-sm text-muted-foreground">No image selected</span>
              )}
            </div>
          </div>
        </div>
      </Card>

      <div>
        <div className="font-semibold mb-3">All images ({images?.length ?? 0})</div>
        {isLoading ? (
          <div className="text-muted-foreground">Loading…</div>
        ) : (images?.length ?? 0) === 0 ? (
          <div className="text-sm text-muted-foreground">No images yet.</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {images!.map((img) => (
              <Card key={img.id} className="overflow-hidden">
                <div className="aspect-square bg-muted">
                  <StorageImage src={img.image_url} alt={img.caption ?? ""} className="w-full h-full object-cover" />
                </div>
                <div className="p-3 space-y-2">
                  <Input
                    defaultValue={img.caption ?? ""}
                    placeholder="Caption (EN)"
                    onBlur={(e) => {
                      const v = e.target.value.trim() || null;
                      if (v !== img.caption) updateMut.mutate({ id: img.id, patch: { caption: v } });
                    }}
                  />
                  <Input
                    defaultValue={img.caption_ne ?? ""}
                    placeholder="Caption (नेपाली)"
                    onBlur={(e) => {
                      const v = e.target.value.trim() || null;
                      if (v !== img.caption_ne) updateMut.mutate({ id: img.id, patch: { caption_ne: v } });
                    }}
                  />
                  <div className="flex items-center gap-2">
                    <Label className="text-xs">Order</Label>
                    <Input
                      type="number"
                      className="h-8 w-20"
                      defaultValue={img.sort_order}
                      onBlur={(e) => {
                        const v = Number(e.target.value) || 0;
                        if (v !== img.sort_order) updateMut.mutate({ id: img.id, patch: { sort_order: v } });
                      }}
                    />
                    <div className="ml-auto flex items-center gap-2">
                      <Label className="text-xs">Active</Label>
                      <Switch
                        checked={img.active}
                        onCheckedChange={(v) => updateMut.mutate({ id: img.id, patch: { active: v } })}
                      />
                    </div>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      if (confirm("Remove this image?")) deleteMut.mutate(img.id);
                    }}
                  >
                    <Trash2 className="size-3 mr-1" /> Remove
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
