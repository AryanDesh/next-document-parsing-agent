import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { auth } from "./auth";
import { api, internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";

// Supported file types for LlamaParse
const SUPPORTED_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/tiff",
  "image/bmp",
  "image/heic",
];

const SUPPORTED_EXTENSIONS = ["pdf", "doc", "docx", "xls", "xlsx", "txt", "jpg", "jpeg", "png", "gif", "tiff", "bmp", "heic"];

function validateFileType(file: File): void {
  const documentFormat = file.type || "application/octet-stream";
  const fileExtension = file.name.split('.').pop()?.toLowerCase();
  
  const isMimeTypeSupported = SUPPORTED_MIME_TYPES.includes(documentFormat);
  const isExtensionSupported = fileExtension && SUPPORTED_EXTENSIONS.includes(fileExtension);
  
  if (!isMimeTypeSupported && !isExtensionSupported) {
    throw new Error(`Unsupported file type: ${documentFormat} (${file.name}). Supported types: PDF, DOCX, XLSX, XLS, PNG, JPG, JPEG, TIFF, BMP, HEIC`);
  }
}

const http = httpRouter();

auth.addHttpRoutes(http);

// 1. Signin Route
http.route({
  path: "/api/signin",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    try {
      const body = await req.json();
      const { email, password, flow } = body;

      if (!email || !password) {
        return new Response(
          JSON.stringify({ error: "Email and password are required" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      // Use the existing auth signIn function
      const result = await ctx.runAction(api.auth.signIn, {
        provider: "password",
        params: { email, password, flow: flow || "signIn" },
      });

      return new Response(JSON.stringify({ success: true, result }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      console.error("Signin error:", error);
      return new Response(
        JSON.stringify({ 
          error: error instanceof Error ? error.message : "Authentication failed" 
        }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }
  }),
});

// 2. Policy Document Upload API
http.route({
  path: "/api/policy/upload",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    try {
      // Parse FormData for file uploads
      const formData = await req.formData();
      
      const targetUserId = formData.get("targetUserId") as string;

      if (!targetUserId) {
        return new Response(
          JSON.stringify({ error: "Target user ID is required" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      // Process uploaded files
      const files: File[] = [];
      
      // Extract all files from FormData
      for (const [key, value] of formData.entries()) {
        if (key.startsWith("file") && value instanceof File) {
          files.push(value);
        }
      }

      if (files.length === 0) {
        return new Response(
          JSON.stringify({ error: "At least one file is required" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      // Upload files to storage and create document records
      const uploadPromises = files.map(async (file) => {
        // Generate upload URL
        const uploadUrl = await ctx.storage.generateUploadUrl();
        
        // Upload file to Convex storage
        const uploadResponse = await fetch(uploadUrl, {
          method: "POST",
          body: file,
        });

        if (!uploadResponse.ok) {
          throw new Error(`Failed to upload file: ${file.name}`);
        }

        const { storageId } = await uploadResponse.json();

        // Validate file type is supported by LlamaParse
        validateFileType(file);
        
        // Determine document format from file type
        const documentFormat = file.type || "application/octet-stream";

        return {
          fileName: file.name,
          storageId,
          documentFormat,
          fileSize: file.size,
          contentType: file.type,
        };
      });

      const uploadedDocuments = await Promise.all(uploadPromises);

      // Create wrapper function that excludes Maxim observability
      const result = await ctx.runMutation(internal.documents.savePolicyDocumentsHttp, {
        documents: uploadedDocuments,
        targetUserId: targetUserId as Id<"users">,
      });

      return new Response(JSON.stringify({ 
        success: true, 
        documentIds: result.documentIds,
        filesUploaded: files.length
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      console.error("Policy upload error:", error);
      return new Response(
        JSON.stringify({ 
          error: error instanceof Error ? error.message : "Policy upload failed" 
        }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  }),
});

// 3. Claim Request API
http.route({
  path: "/api/claim/create",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    try {
      // Parse FormData for file uploads
      const formData = await req.formData();
      
      const title = formData.get("title") as string;
      const description = formData.get("description") as string;
      const userId = formData.get("userId") as string;

      if (!title || !description) {
        return new Response(
          JSON.stringify({ error: "Title and description are required" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      if (!userId) {
        return new Response(
          JSON.stringify({ error: "User ID is required" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      if (description.length < 50) {
        return new Response(
          JSON.stringify({ error: "Description must be at least 50 characters long" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      // Create claim using wrapper function
      const claimId = await ctx.runMutation(internal.claims.createClaimHttp, {
        title,
        description,
        userId: userId as Id<"users">,
      });

      // Process uploaded files
      let documentIds: Id<"documents">[] = [];
      const files: File[] = [];
      
      // Extract all files from FormData
      for (const [key, value] of formData.entries()) {
        if (key.startsWith("file") && value instanceof File) {
          files.push(value);
        }
      }

      if (files.length > 0) {
        // Upload files to storage and create document records
        const uploadPromises = files.map(async (file) => {
          // Generate upload URL
          const uploadUrl = await ctx.storage.generateUploadUrl();
          
          // Upload file to Convex storage
          const uploadResponse = await fetch(uploadUrl, {
            method: "POST",
            body: file,
          });

          if (!uploadResponse.ok) {
            throw new Error(`Failed to upload file: ${file.name}`);
          }

          const { storageId } = await uploadResponse.json();

          // Validate file type is supported by LlamaParse
          validateFileType(file);
          
          // Determine document format from file type
          const documentFormat = file.type || "application/octet-stream";

          return {
            fileName: file.name,
            storageId,
            documentFormat,
            fileSize: file.size,
            contentType: file.type,
          };
        });

        const uploadedDocuments = await Promise.all(uploadPromises);

        // Save documents to database
        const result = await ctx.runMutation(internal.documents.saveDocumentsHttp, {
          documents: uploadedDocuments.map(doc => ({
            claimId,
            fileName: doc.fileName,
            fileType: "claim" as const,
            storageId: doc.storageId,
            documentFormat: doc.documentFormat,
            fileSize: doc.fileSize,
            contentType: doc.contentType,
          })),
          userId: userId as Id<"users">,
        });
        documentIds = result.documentIds;
      }

      return new Response(JSON.stringify({ 
        success: true, 
        claimId,
        documentIds,
        filesUploaded: files.length
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      console.error("Claim creation error:", error);
      return new Response(
        JSON.stringify({ 
          error: error instanceof Error ? error.message : "Claim creation failed" 
        }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  }),
});

// 4. Claim Status Polling API
http.route({
  path: "/api/claim/status",
  method: "GET",
  handler: httpAction(async (ctx, req) => {
    try {
      const url = new URL(req.url);
      const claimId = url.searchParams.get("claimId");
      const userId = url.searchParams.get("userId");

      if (!claimId) {
        return new Response(
          JSON.stringify({ error: "Claim ID is required" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      if (!userId) {
        return new Response(
          JSON.stringify({ error: "User ID is required" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      // Get claim status using wrapper function
      const claimStatus = await ctx.runQuery(internal.claims.getClaimStatusHttp, {
        claimId: claimId as Id<"claims">,
        userId: userId as Id<"users">,
      });

      if (!claimStatus) {
        return new Response(
          JSON.stringify({ error: "Claim not found or access denied" }),
          { status: 404, headers: { "Content-Type": "application/json" } }
        );
      }

      // Determine if claim is completed
      const isCompleted = ["approved", "denied", "requires_review"].includes(claimStatus.status);
      
      return new Response(JSON.stringify({ 
        success: true,
        claimId: claimStatus._id,
        status: claimStatus.status,
        isCompleted,
        analysis: claimStatus.analysis,
        updatedAt: claimStatus.updatedAt,
        // Include analysis progress if available
        analysisProgress: claimStatus.analysis?.analysisProgress,
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      console.error("Status polling error:", error);
      return new Response(
        JSON.stringify({ 
          error: error instanceof Error ? error.message : "Status polling failed" 
        }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  }),
});

export default http;
