import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";

// One process-local MongoClient for auth. Cached on globalThis so Next.js
// dev/HMR reloads reuse it instead of leaking clients. Never closed per request.
const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is missing");

function dbNameFromUri(u) {
  try {
    const path = new URL(u).pathname.replace("/", "");
    if (path) return path;
  } catch { /* fall through */ }
  return "bechedao";
}

globalThis.__bechedawMongo ??= { client: new MongoClient(uri, { maxPoolSize: 20 }) };
const client = globalThis.__bechedawMongo.client;
const db = client.db(process.env.MONGODB_DB || dbNameFromUri(uri));

const baseURL = (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/$/, "");
let issuer = baseURL;
try { issuer = new URL(baseURL).origin; } catch { /* keep raw */ }

export const auth = betterAuth({
  baseURL,
  // Accept auth requests from the configured app origin AND local dev
  // origins. Without trustedOrigins, Better Auth rejects any Origin that
  // does not match BETTER_AUTH_URL (e.g. deploying with the production
  // URL in .env then logging in on localhost gives 403 Invalid origin).
  trustedOrigins: [
    issuer,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    ...(process.env.NEXT_PUBLIC_APP_URL ? [process.env.NEXT_PUBLIC_APP_URL] : []),
  ].filter(Boolean),
  secret: process.env.BETTER_AUTH_SECRET,
  database: mongodbAdapter(db, { client }),
  emailAndPassword: { enabled: true },
  ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        socialProviders: {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          },
        },
      }
    : {}),
  user: {
    additionalFields: {
      // Privileged fields are server-managed only (input: false).
      role: { type: "string", required: false, defaultValue: "user", input: false },
      sellerStatus: { type: "string", required: false, input: false },
      isBanned: { type: "boolean", required: false, defaultValue: false, input: false },
      // Only accountType may come from the registration form.
      accountType: { type: "string", required: false, defaultValue: "buyer", input: true },
      phone: { type: "string", required: false, input: true },
      address: { type: "string", required: false, input: true },
      businessName: { type: "string", required: false, input: true },
      businessDescription: { type: "string", required: false, input: true },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          // Registration intent -> trusted role mapping. Clients can never
          // set role/sellerStatus/isBanned directly.
          const wantsSell = user.accountType === "sell";
          return {
            data: {
              ...user,
              role: wantsSell ? "seller" : "user",
              sellerStatus: wantsSell ? "pending" : undefined,
              isBanned: false,
            },
          };
        },
      },
      update: {
        before: async (user) => {
          // Strip any attempt to change privileged fields via profile update.
          const { role, sellerStatus, isBanned, ...rest } = user;
          return { data: rest };
        },
      },
    },
  },
  plugins: [
    jwt({
      jwt: {
        issuer,
        audience: issuer,
        expirationTime: "15m",
        definePayload: (session) => ({
          email: session.user.email,
          name: session.user.name,
        }),
      },
    }),
  ],
});
