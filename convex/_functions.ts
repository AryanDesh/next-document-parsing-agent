import {
  internalMutation as rawInternalMutation,
  mutation as rawMutation,
} from "./_generated/server";

import {
  customCtx,
  customMutation,
} from "convex-helpers/server/customFunctions";
import { Triggers } from "convex-helpers/server/triggers";
import { DataModel } from "./_generated/dataModel";

// Initialize triggers with our schema types
const triggers = new Triggers<DataModel>();

// Trigger for claims deletion - cascade to documents and messages
triggers.register("claims", async (ctx, change) => {
  // Only trigger on deletions
  if (!change.oldDoc || change.newDoc) return;

  const claimId = change.id;
  console.log("Claim deleted, cascading deletions for claim:", claimId);

  // Delete all documents for this claim (documents trigger will handle chunks and storage)
  const documents = await ctx.db
    .query("documents")
    .withIndex("by_claim", (q) => q.eq("claimId", claimId))
    .collect();

  for (const document of documents) {
    await ctx.db.delete(document._id);
  }

  console.log(
    `Cascade deletion completed for claim ${claimId}: ${documents.length} documents`,
  );
});

// Trigger for documents deletion - cascade to chunks and storage
triggers.register("documents", async (ctx, change) => {
  // Only trigger on deletions
  if (!change.oldDoc || change.newDoc) return;

  const documentId = change.id;
  const document = change.oldDoc;
  console.log(
    "Document deleted, cascading deletions for document:",
    documentId,
  );

  // Delete all chunks for this document
  const chunks = await ctx.db
    .query("chunks")
    .withIndex("by_document", (q) => q.eq("documentId", documentId))
    .collect();

  for (const chunk of chunks) {
    await ctx.db.delete(chunk._id);
  }

  // Delete the storage file
  try {
    await ctx.storage.delete(document.storageId);
    console.log(`Storage file deleted: ${document.storageId}`);
  } catch (error) {
    console.error(
      `Failed to delete storage file ${document.storageId}:`,
      error,
    );
  }

  console.log(
    `Cascade deletion completed for document ${documentId}: ${chunks.length} chunks, 1 storage file`,
  );
});

// Export wrapped mutations that include trigger functionality
export const mutation = customMutation(rawMutation, customCtx(triggers.wrapDB));
export const internalMutation = customMutation(
  rawInternalMutation,
  customCtx(triggers.wrapDB),
);
