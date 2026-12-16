import { z } from "zod";
import { handler, json, parseBody, requireAdmin } from "@/lib/api";
import { SETTING_DEFAULTS, setSettings, type SettingKey } from "@/lib/settings";

const keys = Object.keys(SETTING_DEFAULTS) as [SettingKey, ...SettingKey[]];
const BOOL = new Set<SettingKey>(["allowGuestCheckout", "codEnabled", "mpesaEnabled", "cardEnabled", "aiEnabled"]);

const schema = z
  .record(z.enum(keys), z.string().max(4000))
  .superRefine((v, ctx) => {
    for (const [k, val] of Object.entries(v)) {
      if (BOOL.has(k as SettingKey) && val !== "true" && val !== "false") ctx.addIssue({ code: "custom", path: [k], message: "Must be true or false" });
      if (k === "whatsappNumber" && val && !/^254\d{9}$/.test(val)) ctx.addIssue({ code: "custom", path: [k], message: "Use international format, e.g. 2547XXXXXXXX" });
      if (k.startsWith("social") && val && !/^https:\/\//.test(val)) ctx.addIssue({ code: "custom", path: [k], message: "Social links must start with https://" });
    }
    const pay = ["codEnabled", "mpesaEnabled", "cardEnabled"] as const;
    if (pay.every((p) => v[p] === "false")) ctx.addIssue({ code: "custom", path: ["codEnabled"], message: "Keep at least one payment method enabled." });
  });

export const PATCH = handler(async (req: Request) => {
  await requireAdmin();
  const body = await parseBody(req, schema);
  await setSettings(body);
  return json({ ok: true });
});
