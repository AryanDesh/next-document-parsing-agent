import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Claim status validator
export const claimStatusValidator = v.union(
  v.literal("pending"),
  v.literal("parsing_documents"),
  v.literal("ingesting_data"),
  v.literal("processing_claim"),
  v.literal("approved"),
  v.literal("denied"),
  v.literal("requires_review"),
);

// Decision status validator (subset of claim status for final decisions)
export const decisionStatusValidator = v.union(
  v.literal("approved"),
  v.literal("denied"),
  v.literal("requires_review"),
  v.literal("pending"),
);

// Embedding status validator - keeping for progress tracking
export const embeddingStatusValidator = v.union(
  v.literal("pending"),
  v.literal("processing"),
  v.literal("completed"),
  v.literal("failed"),
);

// Analysis progress tracking
export const analysisProgressValidator = v.object({
  stage: v.union(
    v.literal("initializing"),
    v.literal("classifying"),
    v.literal("coverage_analysis"),
    v.literal("eligibility_check"),
    v.literal("documentation_review"),
    v.literal("risk_assessment"),
    v.literal("evidence_extraction"),
    v.literal("finalizing"),
    v.literal("completed"),
    v.literal("failed"),
  ),
  completedStages: v.array(v.string()),
  startedAt: v.number(),
  lastUpdated: v.number(),
  errors: v.optional(v.array(v.string())),
});

export const llmUsageValidator = v.object({
  promptTokens: v.number(),
  completionTokens: v.number(),
  totalTokens: v.number(),
  latencyMs: v.number(),
});

// Individual analysis component validators for parallel processing
export const claimClassificationValidator = v.object({
  claimType: v.string(),
  primaryCategory: v.string(),
  subCategories: v.array(v.string()),
  complexity: v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
  confidence: v.number(),
  reasoning: v.string(),
});

export const coverageAnalysisValidator = v.object({
  applicable: v.boolean(),
  coverageType: v.string(),
  coverageAmount: v.union(v.null(), v.number()),
  deductible: v.union(v.null(), v.number()),
  coveredPerils: v.array(v.string()),
  exclusions: v.array(v.string()),
  policyLimits: v.union(
    v.null(),
    v.object({
      annual: v.union(v.null(), v.number()),
      perIncident: v.union(v.null(), v.number()),
    }),
  ),
  reasoning: v.string(),
});

export const eligibilityCheckValidator = v.object({
  meets_criteria: v.boolean(),
  missing_requirements: v.array(v.string()),
  policy_active: v.boolean(),
  premium_current: v.boolean(),
  notification_timely: v.boolean(),
  jurisdictional_compliance: v.boolean(),
  reasoning: v.string(),
});

export const documentationReviewValidator = v.object({
  complete: v.boolean(),
  missing_documents: v.array(v.string()),
  quality_score: v.number(),
  document_types_found: v.array(v.string()),
  authenticity_flags: v.array(v.string()),
  consistency_score: v.number(),
  reasoning: v.string(),
});

export const riskAssessmentValidator = v.object({
  fraud_indicators: v.array(v.string()),
  risk_level: v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
  requires_investigation: v.boolean(),
  financial_risk_score: v.number(),
  behavioral_flags: v.array(v.string()),
  pattern_analysis: v.string(),
  reasoning: v.string(),
});

export const evidenceExtractionValidator = v.object({
  supporting_policy_sections: v.array(v.string()),
  relevant_claim_details: v.array(v.string()),
  key_facts: v.array(v.string()),
  regulatory_considerations: v.array(v.string()),
  precedent_cases: v.array(v.string()),
  reasoning: v.string(),
});

// Comprehensive analysis validator with parallel component results
export const claimAnalysisValidator = v.object({
  decision: decisionStatusValidator,
  confidence: v.number(),

  // Parallel analysis components
  classification: v.optional(claimClassificationValidator),
  coverageAnalysis: v.optional(coverageAnalysisValidator),
  eligibilityCheck: v.optional(eligibilityCheckValidator),
  documentationReview: v.optional(documentationReviewValidator),
  riskAssessment: v.optional(riskAssessmentValidator),
  evidenceExtraction: v.optional(evidenceExtractionValidator),

  // Overall analysis
  recommendations: v.array(v.string()),
  reasoning: v.string(),

  // Processing metadata
  analysisProgress: v.optional(analysisProgressValidator),
  processingTime: v.optional(v.number()),
});

export const applicationTables = {
  claims: defineTable({
    userId: v.id("users"),
    title: v.string(),
    description: v.string(), // Now required with detailed explanation
    status: claimStatusValidator,
    // Comprehensive AI analysis results
    analysis: v.optional(claimAnalysisValidator),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"]),

  documents: defineTable({
    claimId: v.optional(v.id("claims")), // Optional for policy documents
    userId: v.id("users"),
    fileName: v.string(),
    fileType: v.union(v.literal("claim"), v.literal("policy")),
    storageId: v.id("_storage"),
    documentFormat: v.string(), // Only LlamaParse supported formats
    extractedText: v.optional(v.string()),
    uploadedAt: v.number(),
    // Simplified metadata
    fileSize: v.optional(v.number()),
    contentType: v.optional(v.string()),
    // Embedding progress tracking - keeping detailed for transparency
    embeddingStatus: v.optional(embeddingStatusValidator),
    embeddingProgress: v.optional(
      v.object({
        totalChunks: v.number(),
        processedChunks: v.number(),
        failedChunks: v.number(),
        lastProcessedAt: v.number(),
      }),
    ),
    embeddingError: v.optional(v.string()),
  })
    .index("by_claim", ["claimId"])
    .index("by_file_type", ["fileType"])
    .index("by_user_and_file_type", ["userId", "fileType"]),

  // Document chunks for vector search - simplified metadata
  chunks: defineTable({
    documentId: v.id("documents"),
    userId: v.id("users"),
    claimId: v.optional(v.id("claims")),
    content: v.string(),
    embedding: v.array(v.float64()),
    chunkIndex: v.number(),
    // Simplified chunk metadata
    startIndex: v.optional(v.number()),
    endIndex: v.optional(v.number()),
  })
    .vectorIndex("by_content", {
      vectorField: "embedding",
      dimensions: 1536,
      filterFields: ["userId", "claimId", "documentId"],
    })
    .index("by_document", ["documentId"])
    .index("by_claim", ["claimId"]),

  // Custom users table with role field
  users: defineTable({
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    email: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
    role: v.union(v.literal("admin"), v.literal("user")), // Role field for admin access
  })
    .index("email", ["email"])
    .index("by_role", ["role"]),
};

const schema = defineSchema({
  ...authTables,
  ...applicationTables,
});

export default schema;
