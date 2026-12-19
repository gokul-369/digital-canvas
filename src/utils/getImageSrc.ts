// Bundle local gallery assets via Vite so Vercel serves them directly with
// content-hashed filenames instead of relying on jsDelivr (which 403s >50MB repos).
function indexByFilename(modules: Record<string, string>) {
  const byFilename: Record<string, string> = {};
  const filenameByUrl = new Map<string, string>();
  for (const [path, url] of Object.entries(modules)) {
    const filename = path.split("/").pop();
    if (filename) {
      byFilename[filename] = url;
      filenameByUrl.set(url, filename);
    }
  }
  return { byFilename, filenameByUrl };
}

const thumbIndex = indexByFilename(
  import.meta.glob("../assets/thumb/*.webp", {
    eager: true,
    import: "default",
  }) as Record<string, string>,
);
const mediumIndex = indexByFilename(
  import.meta.glob("../assets/medium/*.webp", {
    eager: true,
    import: "default",
  }) as Record<string, string>,
);
const fullIndex = indexByFilename(
  import.meta.glob("../assets/full/*.webp", {
    eager: true,
    import: "default",
  }) as Record<string, string>,
);

export function getFullImageUrl(filename: string): string {
  return fullIndex.byFilename[filename] || filename;
}

export function getImageSet(src: string) {
  const filename =
    fullIndex.filenameByUrl.get(src) ||
    mediumIndex.filenameByUrl.get(src) ||
    thumbIndex.filenameByUrl.get(src) ||
    src.split("/").pop() ||
    src;

  const full = fullIndex.byFilename[filename] || src;
  // image15.webp (Mailboxes) and image31.webp (White town) do not have medium variants;
  // falling back to full ensures they render seamlessly.
  const medium = mediumIndex.byFilename[filename] || full;
  const thumb = thumbIndex.byFilename[filename] || medium;

  return { thumb, medium, full };
}

