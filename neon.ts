import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  auth: true,
  buckets: {
    "site-assets": {
      access: "public_read",
    },
    "booking-attachments": {
      access: "private",
    },
  },
});
