import { useQuery } from "@tanstack/react-query";
import { resolveImageUrl, storagePathFromUrl } from "@/lib/storage";

export function useStorageUrl(url: string | null | undefined) {
  const src = url ?? "";
  const needsSigning = !!storagePathFromUrl(src);
  const { data } = useQuery({
    queryKey: ["signed-url", src],
    queryFn: () => resolveImageUrl(src),
    enabled: needsSigning,
    staleTime: 50 * 60 * 1000,
  });
  return needsSigning ? (data ?? "") : src;
}

type Props = Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src: string | null | undefined;
};

export function StorageImage({ src, alt = "", ...rest }: Props) {
  const resolved = useStorageUrl(src);
  if (!resolved) return null;
  return <img src={resolved} alt={alt} {...rest} />;
}
