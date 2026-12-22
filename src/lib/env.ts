import { z } from "zod";

// NEXT_PUBLIC_* values are inlined at build time, so each one must be referenced
// statically (process.env.NAME), never through a dynamic lookup.
const schema = z.object({
  // No localhost URL in this message: it ships in the client bundle, and CI fails a
  // production build that contains "http://localhost" (see the deploy job).
  NEXT_PUBLIC_API_URL: z.url({
    message: "NEXT_PUBLIC_API_URL must be a full URL to the Django API, ending in /api (e.g. https://<backend>.onrender.com/api)",
  }),
  NEXT_PUBLIC_ONESIGNAL_APP_ID: z.string().default(""),
  NEXT_PUBLIC_SITE_NAME: z.string().default("StarClinch Demo"),
});

const parsed = schema.safeParse({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_ONESIGNAL_APP_ID: process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID,
  NEXT_PUBLIC_SITE_NAME: process.env.NEXT_PUBLIC_SITE_NAME,
});

if (!parsed.success) {
  throw new Error(
    `Invalid environment configuration:\n${z.prettifyError(parsed.error)}\nCopy .env.example to .env.local and fill it in.`,
  );
}

export const env = {
  apiUrl: parsed.data.NEXT_PUBLIC_API_URL.replace(/\/+$/, ""),
  oneSignalAppId: parsed.data.NEXT_PUBLIC_ONESIGNAL_APP_ID,
  siteName: parsed.data.NEXT_PUBLIC_SITE_NAME,
} as const;
