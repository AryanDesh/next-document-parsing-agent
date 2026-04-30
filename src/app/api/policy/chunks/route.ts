import { NextRequest, NextResponse } from "next/server";
import { fetchQuery, fetchAction } from "convex/nextjs";
import { api } from "../../../../../convex/_generated/api";
import { z } from "zod";

const BodySchema = z.object({
  email: z.string().email("Invalid email address"),
  claimTitle: z.string().optional(),
  claimDescription: z.string().min(1, "Claim description is required"),
  limit: z.number().int().positive().max(50).optional().default(20),
});

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch (parseError) {
      return NextResponse.json(
        { error: "Invalid JSON in request body" },
        { status: 400 }
      );
    }
    
    const parsed = BodySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request body", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { email, claimTitle, claimDescription, limit } = parsed.data;

    // Look up user by email
    const user = await fetchQuery(api.users.getUserByEmail, { email });

    if (!user) {
      return NextResponse.json(
        { error: `User with email ${email} not found` },
        { status: 404 }
      );
    }

    // Build search query from claim details
    // Combine title and description for better semantic search
    const searchQuery = claimTitle
      ? `${claimTitle}\n${claimDescription}`
      : claimDescription;

    console.log(`[Policy Chunks API] Searching for user ${user._id} with query: ${searchQuery.substring(0, 100)}...`);

    // Retrieve policy document chunks (no claimId needed for policy documents)
    let policyChunks;
    try {
      policyChunks = await fetchAction(api.documents.searchDocumentChunks, {
        userId: user._id,
        query: searchQuery,
        limit,
        // claimId is omitted - this will return policy document chunks only
      });
      console.log(`[Policy Chunks API] Retrieved ${policyChunks?.length || 0} chunks`);
    } catch (error) {
      console.error("[Policy Chunks API] Error retrieving policy chunks:", error);
      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Failed to retrieve policy document chunks",
          details: "The policy document may not be processed yet or chunks may not be available.",
        },
        { status: 500 }
      );
    }

    // Check if we got empty results
    if (!policyChunks || policyChunks.length === 0) {
      console.warn(`[Policy Chunks API] No chunks found for user ${user._id}`);
      return NextResponse.json(
        {
          error: "No policy document chunks found",
          message:
            "No chunks were found. Possible reasons: 1) No policy document uploaded for this user, 2) The document is still being processed, 3) The document has no chunks, or 4) The search query didn't match any chunks.",
          userId: user._id,
          userEmail: user.email,
          searchQuery: searchQuery.substring(0, 200), // Include first 200 chars for debugging
        },
        { status: 404 }
      );
    }

    // Log chunk structure for debugging
    console.log(`[Policy Chunks API] Chunks structure:`, {
      count: policyChunks.length,
      firstChunk: policyChunks[0] ? {
        hasId: !!policyChunks[0]._id,
        hasContent: !!policyChunks[0].content,
        hasScore: typeof policyChunks[0]._score !== 'undefined',
        hasDocumentId: !!policyChunks[0].documentId,
        hasDocumentTitle: !!policyChunks[0].documentTitle,
        contentLength: policyChunks[0].content?.length || 0,
      } : null,
    });

    // Group chunks by document for better organization
    const groupedChunks = policyChunks.reduce(
      (acc, chunk) => {
        const docId = chunk.documentId as string;
        if (!acc[docId]) {
          acc[docId] = {
            documentId: docId,
            documentTitle: chunk.documentTitle || "Unknown Document",
            chunks: [],
          };
        }
        acc[docId].chunks.push({
          _id: chunk._id as string,
          content: chunk.content || "",
          _score: chunk._score || 0,
          chunkIndex: chunk.chunkIndex || 0,
        });
        return acc;
      },
      {} as Record<
        string,
        {
          documentId: string;
          documentTitle: string;
          chunks: Array<{
            _id: string;
            content: string;
            _score: number;
            chunkIndex: number;
          }>;
        }
      >
    );

    const response = {
      success: true,
      userId: user._id,
      userEmail: user.email,
      totalChunks: policyChunks.length,
      documents: Object.values(groupedChunks).map((doc) => ({
        ...doc,
        chunks: doc.chunks.sort((a, b) => b._score - a._score),
      })),
      // Also return flat list for convenience
      chunks: policyChunks.map((chunk) => ({
        _id: chunk._id,
        documentId: chunk.documentId,
        documentTitle: chunk.documentTitle,
        content: chunk.content,
        _score: chunk._score,
        chunkIndex: chunk.chunkIndex,
      })),
    };

    console.log(`[Policy Chunks API] Response prepared:`, {
      totalChunks: response.totalChunks,
      documentCount: response.documents.length,
      chunksInResponse: response.chunks.length,
    });

    return NextResponse.json(response);
  } catch (error) {
    console.error("Policy chunks retrieval error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to retrieve policy chunks",
      },
      { status: 500 }
    );
  }
}
