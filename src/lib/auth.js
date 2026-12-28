import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import { toNextJsHandler } from "better-auth/next-js";

// Serverless-safe Mongo lifecycle (Vercel): a MongoClient captured at module
// scope can end up with a closed topology after a function's first slow /
// killed invocation (MongoTopologyClosedError on every later request, while
// static pages keep working). So the auth instance is built lazily, its
// connection is ping-verified before each request, and on failure a FRESH
// client + auth instance is built (a closed topology cannot be reopened).
// In a warm instance the ping is a cheap no-op success path.
const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is missing");

function dbNameFromUri(u) {
  try {
    const path = new URL(u).pathname.replace("/", "");
    if (path) return path;
  } catch { /* fall through */ }
  return "bechedao";
}
const DB_NAME = process.env.MONGODB_DB || dbNameFromUri(uri);

const baseURL = (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/$/, "");
let issuer = baseURL;
try { issuer = new URL(baseURL).origin; } catch { /* keep raw */ }

function createInstance() {
  const client = new MongoClient(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
  });
  const db = client.db(DB_NAME);
  const auth = betterAuth({
    baseURL,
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
        role: { type: "string", required: false, defaultValue: "user", input: false },
        sellerStatus: { type: "string", required: false, input: false },
        isBanned: { type: "boolean", required: false, defaultValue: false, input: false },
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
  return { client, db, auth, handler: toNextJsHandler(auth.handler) };
}

let current = null; // { client, db, auth, handler, ready: Promise }

async function buildCurrent() {
  const inst = createInstance();
  const ready = inst.client.connect();
  current = { ...inst, ready };
  await ready;
  return current;
}

export async function getAuthHandler() {
  try {
    if (!current) await buildCurrent();
    else {
      await current.ready;
      await current.db.command({ ping: 1 }); // verify topology still alive
    }
    return current.handler;
  } catch {
    // Closed/failed topology: discard and rebuild a fresh client once.
    try { await current?.client?.close().catch(() => {}); } catch { /* ignore */ }
    current = null;
    const inst = await buildCurrent();
    return inst.handler;
  }
}

// Kept for any existing imports; prefer getAuthHandler in the route handler.
export async function getAuth() {
  await getAuthHandler();
  return current.auth;
}
