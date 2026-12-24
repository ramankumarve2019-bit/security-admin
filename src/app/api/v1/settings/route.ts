import { z } from "zod";
import { apiRoute } from "@/lib/api/handler";
import {
  loadOrgSettings,
  orgSettingsSchema,
  saveOrgSettings,
} from "@/lib/settings";

export const GET = apiRoute(
  { permission: "settings.read" },
  async () => loadOrgSettings(),
);

export const PUT = apiRoute(
  {
    permission: "settings.update",
    body: orgSettingsSchema,
    audit: {
      action: "SETTINGS_UPDATED",
      entityType: "CompanyProfile",
      summary: "Updated the organization settings",
    },
  },
  async ({ body }) =>
    saveOrgSettings(body as z.infer<typeof orgSettingsSchema>),
);
