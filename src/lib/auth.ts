import "server-only";

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";

import { rejectProtectedFieldUpdate } from "@/lib/auth-hooks";
import { db } from "@/lib/db";

// BETTER_AUTH_SECRET et BETTER_AUTH_URL sont lus dans l'environnement.
export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  user: {
    // `name` de Better Auth correspond au prénom ; le nom est un champ en plus
    fields: { name: "firstName" },
    additionalFields: {
      lastName: { type: "string", required: false, input: true },
      role: { type: "string", required: true, input: true },
      birthDate: { type: "date", required: true, input: true },
      cguAcceptedAt: { type: "date", required: true, input: true },
      cguVersion: { type: "string", required: true, input: true },
    },
  },
  databaseHooks: {
    user: {
      update: {
        before: async (data) => {
          rejectProtectedFieldUpdate(data);
        },
      },
    },
  },
  plugins: [nextCookies()],
});
