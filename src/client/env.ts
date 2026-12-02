import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

// This parses the enviorment variables according to a zod schema and provides them to the client

export const CLIENT_ENV = createEnv({
  clientPrefix: "VITE_",
  client: {
    // The SASE app's Supabase project, used only by the /live quiz host page.
    // Optional so the rest of the site builds without them.
    VITE_SUPABASE_URL: z.string().url().optional(),
    VITE_SUPABASE_PUBLISHABLE_KEY: z.string().min(1).optional(),
  },
  runtimeEnv: import.meta.env,
});
