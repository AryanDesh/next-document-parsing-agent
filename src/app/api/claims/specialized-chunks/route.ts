import { z } from "zod";
import { NextRequest } from "next/server";
import { fetchAction } from "convex/nextjs";
import { api } from "~/convex/_generated/api";
import type { Id } from "~/convex/_generated/dataModel";

const BodySchema = z.object({
  claimId: z.string().min(1, "claimId is required"),
  userId: z.string().min(1, "userId is required"),
  query: z.string().min(1, "query is required"),
});

export async function POST(req: NextRequest) {
  const godKey = req.headers.get("x-god-key");
  if (!godKey || godKey !== process.env.GOD_KEY) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Malformed body", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { claimId, userId, query } = parsed.data;

  try {
    const result = await fetchAction(api.claimAINode.getSpecializedChunksRaw, {
      claimId: claimId as Id<"claims">,
      userId: userId as Id<"users">,
      query,
    });
    return Response.json(result, { status: 200 });
  } catch (error) {
    console.error("specialized-chunks error", error);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
