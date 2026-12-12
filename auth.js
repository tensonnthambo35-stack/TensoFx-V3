
import { betterAuth } from "better-auth";

const APP_URL =
  "https://tensofx-v4.tensonnthambo35.workers.dev";

export function createAuth(env) {
  if (!env.DB) {
    throw new Error("TensoFX database binding is missing.");
  }

  if (!env.BETTER_AUTH_SECRET) {
    throw new Error("Better Auth secret is missing.");
  }

  return betterAuth({
    appName: "TensoFX",

    baseURL: APP_URL,
    basePath: "/api/auth",

    secret: env.BETTER_AUTH_SECRET,

    database: env.DB,

    trustedOrigins: [APP_URL],

    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128
    },

    advanced: {
      ipAddress: {
        ipAddressHeaders: ["cf-connecting-ip"]
      }
    }
  });
}
