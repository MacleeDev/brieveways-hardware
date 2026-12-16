import { handler, HttpError, json, limit, requireAdmin } from "@/lib/api";
import { storeImage } from "@/lib/storage";

export const POST = handler(async (req: Request) => {
  await requireAdmin();
  limit(req, "upload", 60, 10 * 60_000);
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "No file uploaded.");
  return json({ url: await storeImage(file) }, 201);
});
