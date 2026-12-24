import { z } from "zod";
import { prisma } from "@/lib/prisma";

/**
 * Company profile settings. The console keeps a single company profile row,
 * which is edited from `/admin/settings`.
 */
export const COMPANY_PROFILE_ID = "00000000-0000-0000-0000-000000000001";

export type OrgSettings = {
  companyName: string;
  legalName: string;
  supportEmail: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  gstNumber: string;
  website: string;
};

export const ORG_SETTING_LABELS: Record<keyof OrgSettings, string> = {
  companyName: "Company name",
  legalName: "Legal entity name",
  supportEmail: "Support email",
  phone: "Contact number",
  address: "Registered address",
  city: "City",
  state: "State",
  pinCode: "PIN code",
  gstNumber: "GST number",
  website: "Website",
};

export const DEFAULT_ORG_SETTINGS: OrgSettings = {
  companyName: "Sentinel Workforce",
  legalName: "",
  supportEmail: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pinCode: "",
  gstNumber: "",
  website: "",
};

export const orgSettingsSchema = z.object({
  companyName: z.string().trim().min(2, "Company name is required").max(120),
  legalName: z.string().trim().max(120).default(""),
  supportEmail: z
    .string()
    .trim()
    .email("Enter a valid support email")
    .max(160)
    .or(z.literal(""))
    .default(""),
  phone: z.string().trim().max(40).default(""),
  address: z.string().trim().max(240).default(""),
  city: z.string().trim().max(80).default(""),
  state: z.string().trim().max(80).default(""),
  pinCode: z.string().trim().max(12).default(""),
  gstNumber: z.string().trim().max(24).default(""),
  website: z.string().trim().max(160).default(""),
});

export type OrgSettingsInput = z.infer<typeof orgSettingsSchema>;

function readWebsite(settings: unknown): string {
  if (typeof settings === "object" && settings !== null && "website" in settings) {
    const website = (settings as { website?: unknown }).website;
    if (typeof website === "string") return website;
  }
  return "";
}

/** Reads the company profile, falling back to the defaults. */
export async function loadOrgSettings(): Promise<OrgSettings> {
  const profile =
    (await prisma.companyProfile.findUnique({
      where: { id: COMPANY_PROFILE_ID },
    })) ?? (await prisma.companyProfile.findFirst({ orderBy: { createdAt: "asc" } }));

  if (!profile) return { ...DEFAULT_ORG_SETTINGS };

  return {
    companyName: profile.name,
    legalName: profile.legalName ?? "",
    supportEmail: profile.email ?? "",
    phone: profile.phone ?? "",
    address: profile.address ?? "",
    city: profile.city ?? "",
    state: profile.state ?? "",
    pinCode: profile.pinCode ?? "",
    gstNumber: profile.gstNumber ?? "",
    website: readWebsite(profile.settings),
  };
}

/** Creates or updates the company profile. */
export async function saveOrgSettings(
  input: OrgSettingsInput,
): Promise<OrgSettings> {
  const existing =
    (await prisma.companyProfile.findUnique({
      where: { id: COMPANY_PROFILE_ID },
      select: { id: true, settings: true },
    })) ??
    (await prisma.companyProfile.findFirst({
      select: { id: true, settings: true },
      orderBy: { createdAt: "asc" },
    }));

  const settings = {
    ...(typeof existing?.settings === "object" && existing.settings !== null
      ? (existing.settings as Record<string, unknown>)
      : {}),
    website: input.website,
  };

  await prisma.companyProfile.upsert({
    where: { id: existing?.id ?? COMPANY_PROFILE_ID },
    create: {
      id: existing?.id ?? COMPANY_PROFILE_ID,
      name: input.companyName,
      legalName: input.legalName || null,
      email: input.supportEmail || null,
      phone: input.phone || null,
      address: input.address || null,
      city: input.city || null,
      state: input.state || null,
      pinCode: input.pinCode || null,
      gstNumber: input.gstNumber || null,
      settings,
    },
    update: {
      name: input.companyName,
      legalName: input.legalName || null,
      email: input.supportEmail || null,
      phone: input.phone || null,
      address: input.address || null,
      city: input.city || null,
      state: input.state || null,
      pinCode: input.pinCode || null,
      gstNumber: input.gstNumber || null,
      settings,
    },
  });

  return loadOrgSettings();
}
