import "server-only";
import { prisma } from "./db";

export const DEFAULT_WELCOME =
  "Hello! Welcome to BRIEVEWAYS HARDWARE. 👋 I’m your AI shopping assistant. What are you looking for today? I can help you find tools, building materials, plumbing supplies and much more!";

// Every value is editable from Admin → Settings / AI Assistant.
// Contact details are deliberately placeholders until the owner fills them in.
export const SETTING_DEFAULTS = {
  storePhone: "[Add phone number]",
  storeEmail: "[Add email address]",
  whatsappNumber: "", // international format without +, e.g. 2547XXXXXXXX
  openingHours: "Mon – Sat: [opening time] – [closing time]\nSun & public holidays: [hours / closed]",
  mapQuery: "Joska, Nairobi, Kenya", // used for the Google Maps embed; replace with exact pin when confirmed
  socialFacebook: "",
  socialInstagram: "",
  socialX: "",
  socialTiktok: "",
  deliveryInfo:
    "We deliver within Joska and surrounding areas. Delivery charges depend on location and order size and are confirmed by our team by phone before dispatch. You can also collect your order at our Joska store.",
  allowGuestCheckout: "true",
  codEnabled: "true",
  mpesaEnabled: "true",
  cardEnabled: "true",
  aiEnabled: "true",
  aiWelcomeMessage: DEFAULT_WELCOME,
  aiSuggestedQuestions: [
    "I need cement for building a house",
    "Show me affordable electric drills",
    "Where can I find PVC pipes?",
    "What roofing materials do you have?",
    "Plumbing materials under KES 5,000",
    "How do I place an order?",
  ].join("\n"),
} as const;

export type SettingKey = keyof typeof SETTING_DEFAULTS;
export type Settings = Record<SettingKey, string>;

export async function getSettings(): Promise<Settings> {
  const rows = await prisma.setting.findMany();
  const out = { ...SETTING_DEFAULTS } as Settings;
  for (const r of rows) if (r.key in out) out[r.key as SettingKey] = r.value;
  return out;
}

export async function getSetting(key: SettingKey): Promise<string> {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row?.value ?? SETTING_DEFAULTS[key];
}

export async function setSettings(values: Partial<Settings>) {
  const entries = Object.entries(values).filter(([k, v]) => k in SETTING_DEFAULTS && typeof v === "string");
  await prisma.$transaction(
    entries.map(([key, value]) =>
      prisma.setting.upsert({ where: { key }, update: { value: value! }, create: { key, value: value! } }),
    ),
  );
}

export const isTrue = (v: string) => v === "true";
