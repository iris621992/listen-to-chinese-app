import type { SupabaseClient } from "@supabase/supabase-js";

export const FEEDBACK_IMAGES_MAX = 3;
const BUCKET = "feedback-images";
const UPLOAD_MAX_BYTES = 1024 * 1024; // The bucket refuses anything larger.
const SOURCE_MAX_BYTES = 20 * 1024 * 1024;
// Tried in order until the picture fits: longest side in pixels, JPEG quality.
const ATTEMPTS = [[1600, 0.82], [1600, 0.6], [1100, 0.6], [800, 0.5]] as const;

/** Redraws a picture as a small JPEG, which also drops hidden data such as its location. */
export async function shrinkImage(file: File): Promise<Blob | null> {
  if (file.size > SOURCE_MAX_BYTES) return null;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return null;
  try {
    for (const [side, quality] of ATTEMPTS) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) return null;
      context.fillStyle = "#fff"; // JPEG has no transparency.
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob && blob.type === "image/jpeg" && blob.size <= UPLOAD_MAX_BYTES) return blob;
    }
    return null;
  } finally {
    bitmap.close();
  }
}

/** Uploads pictures for a report that was just sent. Returns how many were stored. */
export async function sendFeedbackImages(
  client: Pick<SupabaseClient, "rpc" | "storage">, reportId: unknown, images: Blob[],
): Promise<number> {
  if (typeof reportId !== "string" || !images.length) return 0;
  try {
    const { data, error } = await client.rpc("reserve_feedback_images_v1", {
      p_report_id: reportId, p_count: images.length,
    });
    if (error || data?.outcome_code !== "RESERVED" || !Array.isArray(data.paths)) return 0;
    const paths: string[] = data.paths;
    const stored = await Promise.all(paths.map(async (path, index) => {
      try {
        const upload = await client.storage.from(BUCKET)
          .upload(path, images[index], { contentType: "image/jpeg", upsert: false });
        return !upload.error;
      } catch {
        return false;
      }
    }));
    return stored.filter(Boolean).length;
  } catch {
    return 0;
  }
}
