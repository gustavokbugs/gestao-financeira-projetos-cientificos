import { defineConfig } from "@neon/config/v1";

// Infraestrutura no Neon: o banco PostgreSQL da branch e a API (backend/) como Neon Function.
// Publicar: `neon deploy --env .env.local` (o .env.local precisa ter JWT_SECRET; ver README, "API na nuvem").
export default defineConfig({
  auth: false,
  functions: {
    api: {
      name: "gestao financeira api",
      source: "backend/src/funcao.mjs",
      env: {
        NODE_ENV: "production",
        JWT_SECRET: { value: process.env.JWT_SECRET, required: true },
      },
    },
  },
  // Branch policy: per-branch tuning
  branch: (branch) => {
    if (branch.isDefault) {
      // Default branch: no overrides, uses project defaults
      return {};
    }
    if (!branch.exists) {
      // New non-default branches: auto-expire
      // Run `neon checkout <name>` to create a new branch with these settings
      return { ttl: "7d" };
    }
    // Existing branch: no changes
    return {};
  },
});
