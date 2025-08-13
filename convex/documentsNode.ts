import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";

export const createEmbeddings = internalAction({
  args: {
    documentId: v.id("documents"),
  },
  handler: async (ctx, args) => {
    console.log("Starting embedding processing for document:", args.documentId);
    const document = await ctx.runQuery(internal.documents.getDocument, {
      documentId: args.documentId,
    });
    console.log("Document found:", JSON.stringify(document).length);

    if (!document) {
      throw new Error("Document not found");
    }

    console.log(
      `Starting simplified embedding processing for document: ${document.fileName}`,
    );

    const extractedText = document.extractedText || "";
    try {
      // Chunk the text
      const chunks = await ctx.runAction(internal.documents.chunkTextAction, {
        text: extractedText,
      });

      // Update status to processing
      await ctx.runMutation(internal.documents.updateEmbeddingProgress, {
        documentId: args.documentId,
        processedChunks: 0,
        totalChunks: chunks.length,
        status: "processing",
      });

      // Process chunks sequentially
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        try {
          // Generate embedding with retry logic
          const embedding = await ctx.runAction(
            internal.documentProcessor.generateEmbeddingAction,
            {
              text: chunk.content,
            },
          );

          // Store the chunk with its embedding
          await ctx.runMutation(internal.documents.storeChunk, {
            documentId: args.documentId,
            userId: document.userId,
            claimId: document.claimId,
            content: chunk.content,
            embedding,
            chunkIndex: chunk.chunkIndex,
            startIndex: chunk.startIndex,
            endIndex: chunk.endIndex,
          });

          // Update progress after each chunk
          await ctx.runMutation(internal.documents.updateEmbeddingProgress, {
            documentId: args.documentId,
            processedChunks: i + 1,
            totalChunks: chunks.length,
            status: i + 1 >= chunks.length ? "completed" : "processing",
          });
        } catch (error) {
          console.error(`Failed to process chunk ${chunk.chunkIndex}:`, error);
          // Continue processing other chunks
        }
      }

      console.log(`Embedding completed for ${chunks.length} chunks`);
    } catch (error) {
      console.error(`Embedding failed for ${document.fileName}:`, error);
      await ctx.runMutation(internal.documents.updateEmbeddingProgress, {
        documentId: args.documentId,
        processedChunks: 0,
        totalChunks: 0,
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  },
});
