import { v } from "convex/values";
import { internalMutation } from "./_functions";
import { getDefaultClaimAnalysis } from "./claims";
import {
  analysisProgressValidator,
  claimAnalysisValidator,
  claimClassificationValidator,
  coverageAnalysisValidator,
  documentationReviewValidator,
  eligibilityCheckValidator,
  evidenceExtractionValidator,
  riskAssessmentValidator,
} from "./schema";

/**
 * Claim Analysis AI Functions
 * Comprehensive claim processing with intelligent model selection
 * Implements parallel processing with real-time updates
 */

/**
 * Update analysis progress in real-time
 */
export const updateAnalysisProgress = internalMutation({
  args: {
    claimId: v.id("claims"),
    stage: analysisProgressValidator.fields.stage,
    errors: analysisProgressValidator.fields.errors,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const now = Date.now();

    // Get current claim
    const claim = await ctx.db.get(args.claimId);
    if (!claim) {
      throw new Error("Claim not found");
    }

    // Update the claim with progress
    await ctx.db.patch(args.claimId, {
      updatedAt: now,
      analysis: claim.analysis
        ? {
            ...claim.analysis,
            analysisProgress: {
              stage: args.stage,
              completedStages: claim.analysis.analysisProgress
                ? [
                    ...claim.analysis.analysisProgress.completedStages,
                    claim.analysis.analysisProgress.stage,
                  ]
                : [],
              startedAt: claim.analysis?.analysisProgress?.startedAt || now,
              lastUpdated: now,
              errors: args.errors,
            },
          }
        : {
            ...getDefaultClaimAnalysis(),
            analysisProgress: {
              stage: args.stage,
              startedAt: now,
              lastUpdated: now,
              completedStages: [],
            },
          },
    });

    console.log(
      `Analysis progress updated for claim ${args.claimId}: ${args.stage}`,
    );
  },
});

export const updateAnalysisComponent = internalMutation({
  args: {
    claimId: v.id("claims"),
    data: v.union(
      v.object({
        classification: v.optional(claimClassificationValidator),
      }),
      v.object({
        coverageAnalysis: v.optional(coverageAnalysisValidator),
      }),
      v.object({
        eligibilityCheck: v.optional(eligibilityCheckValidator),
      }),
      v.object({
        documentationReview: v.optional(documentationReviewValidator),
      }),
      v.object({
        riskAssessment: v.optional(riskAssessmentValidator),
      }),
      v.object({
        evidenceExtraction: v.optional(evidenceExtractionValidator),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    // Get current claim
    const claim = await ctx.db.get(args.claimId);
    if (!claim) {
      throw new Error("Claim not found");
    }

    // Update the claim with progress
    await ctx.db.patch(args.claimId, {
      updatedAt: now,
      analysis: claim.analysis
        ? {
            ...claim.analysis,
            ...args.data,
          }
        : { ...getDefaultClaimAnalysis(), ...args.data },
    });

    console.log(
      `Analysis progress updated for claim ${args.claimId}: ${Object.keys(args.data)[0]}`,
    );
  },
});

/**
 * Store complete analysis results
 */
export const storeFinalAnalysis = internalMutation({
  args: {
    claimId: v.id("claims"),
    finalAnalysis: v.object({
      decision: claimAnalysisValidator.fields.decision,
      confidence: claimAnalysisValidator.fields.confidence,
      recommendations: claimAnalysisValidator.fields.recommendations,
      reasoning: claimAnalysisValidator.fields.reasoning,
    }),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const claim = await ctx.db.get(args.claimId);
    if (!claim) {
      throw new Error("Claim not found");
    }

    await ctx.db.patch(args.claimId, {
      status: args.finalAnalysis.decision,
      analysis: {
        ...claim.analysis,
        decision: args.finalAnalysis.decision,
        confidence: args.finalAnalysis.confidence,
        recommendations: args.finalAnalysis.recommendations,
        reasoning: args.finalAnalysis.reasoning,
      },
      updatedAt: Date.now(),
    });

    console.log(
      `Complete analysis stored for claim ${args.claimId} with decision: ${args.finalAnalysis.decision}`,
    );
  },
});

export const updateFinalProcessingTime = internalMutation({
  args: {
    claimId: v.id("claims"),
    processingTime: v.number(),
  },
  handler: async (ctx, args) => {
    const claim = await ctx.db.get(args.claimId);
    if (!claim) {
      throw new Error("Claim not found");
    }

    await ctx.db.patch(args.claimId, {
      updatedAt: Date.now(),
      analysis: claim.analysis
        ? {
            ...claim.analysis,
            processingTime: args.processingTime,
          }
        : { ...getDefaultClaimAnalysis(), processingTime: args.processingTime },
    });

    console.log(
      `Processing time updated for claim ${args.claimId}: ${args.processingTime}ms`,
    );
  },
});
