import { getAuthHandler } from "@/lib/auth";

// Allow slower MongoDB cold connects on serverless deployments.
export const maxDuration = 60;

export async function GET(request) {
  const { GET: handlerGet } = await getAuthHandler();
  return handlerGet(request);
}

export async function POST(request) {
  const { POST: handlerPost } = await getAuthHandler();
  return handlerPost(request);
}
