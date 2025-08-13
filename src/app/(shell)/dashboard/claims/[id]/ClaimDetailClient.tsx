"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Preloaded,
  useMutation,
  usePreloadedQuery,
  useQuery,
} from "convex/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "~/convex/_generated/api";
import { Doc, Id } from "~/convex/_generated/dataModel";
import { cn } from "@/lib/utils";

export default function ClaimDetailClient({
  claimPreloaded,
  docsPreloaded,
}: {
  claimPreloaded: Preloaded<typeof api.claims.getClaimWithAuth>;
  docsPreloaded: Preloaded<typeof api.documents.getClaimDocuments>;
}) {
  const claim = usePreloadedQuery(claimPreloaded);
  const documents = usePreloadedQuery(docsPreloaded);
  const deleteClaim = useMutation(api.claims.deleteClaim);
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  if (!claim || !documents) {
    return <div>Loading...</div>;
  }

  const embeddingProgress = computeEmbeddingProgress(documents);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {claim.title}
          </h1>
          <div className="text-muted-foreground text-sm">
            Updated {new Date(claim.updatedAt).toLocaleString()}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge>{claim.status}</Badge>
          <Button
            variant="destructive"
            disabled={deleting}
            onClick={async () => {
              if (!confirm("Delete this claim? This action cannot be undone."))
                return;
              setDeleting(true);
              try {
                await deleteClaim({ claimId: claim._id });
                toast.success("Claim deleted");
                router.push("/dashboard/claims");
              } finally {
                setDeleting(false);
              }
            }}
          >
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </div>
      </div>

      <DecisionBanner claim={claim} />

      <Card>
        <CardHeader>
          <CardTitle>Documents</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Progress value={embeddingProgress.percent} />
            <div className="text-muted-foreground text-sm">
              {embeddingProgress.label}
            </div>
          </div>
          <div className="mt-4 divide-y">
            {documents.map((d) => (
              <div
                key={d._id}
                className="flex items-center justify-between py-3"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">
                    {d.url ? (
                      <a
                        href={d.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:underline"
                      >
                        {d.fileName}{" "}
                        <span className="text-muted-foreground">↗</span>
                      </a>
                    ) : (
                      <span className="opacity-80">{d.fileName}</span>
                    )}
                  </div>
                  <div className="text-muted-foreground text-xs">
                    {d.fileType} • Uploaded{" "}
                    {new Date(d.uploadedAt).toLocaleString()}
                  </div>
                </div>
                <Badge variant="secondary">
                  {d.embeddingStatus ?? "pending"}
                </Badge>
              </div>
            ))}
            {documents.length === 0 ? (
              <div className="text-muted-foreground py-6 text-sm">
                No documents uploaded yet.
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <AnalysisPanels claimId={claim._id} />
    </div>
  );
}

function computeEmbeddingProgress(docs: Array<Doc<"documents">>) {
  const total = docs.length;
  if (total === 0) return { percent: 0, label: "No documents uploaded yet" };
  const completed = docs.filter(
    (d) => d.embeddingStatus === "completed",
  ).length;
  const processing = docs.filter(
    (d) => d.embeddingStatus === "processing",
  ).length;
  const failed = docs.filter((d) => d.embeddingStatus === "failed").length;
  const percent = Math.round(((completed + processing * 0.5) / total) * 100);
  const label = `${completed}/${total} completed${processing ? `, ${processing} processing` : ""}${
    failed ? `, ${failed} failed` : ""
  }`;
  return { percent, label };
}

function AnalysisPanels({ claimId }: { claimId: Id<"claims"> }) {
  // Live query to refresh analysis data without reloading the page
  const claim = useQuery(api.claims.getClaimWithAuth, { claimId });
  const analysis = claim?.analysis;

  return (
    <div className="grid w-full grid-cols-1 gap-4">
      {analysis ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Classification</CardTitle>
            </CardHeader>
            <CardContent>
              {analysis.classification ? (
                <div className="space-y-2 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">
                      {analysis.classification.claimType}
                    </Badge>
                    <Badge>{analysis.classification.primaryCategory}</Badge>
                    {analysis.classification.subCategories.map((s, i) => (
                      <Badge
                        key={i}
                        variant="secondary"
                        className="bg-slate-100"
                      >
                        {s}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-muted-foreground">Complexity:</span>
                    <Badge
                      className={cn(
                        "capitalize",
                        analysis.classification.complexity === "low" &&
                          "bg-emerald-100 text-emerald-900",
                        analysis.classification.complexity === "medium" &&
                          "bg-amber-100 text-amber-900",
                        analysis.classification.complexity === "high" &&
                          "bg-rose-100 text-rose-900",
                      )}
                    >
                      {analysis.classification.complexity}
                    </Badge>
                    <span className="text-muted-foreground">Confidence:</span>
                    <div className="flex min-w-28 items-center gap-2">
                      <Progress
                        value={Math.round(
                          analysis.classification.confidence * 100,
                        )}
                      />
                      <span>
                        {Math.round(analysis.classification.confidence * 100)}%
                      </span>
                    </div>
                  </div>
                  <details className="mt-1">
                    <summary className="text-muted-foreground cursor-pointer">
                      Reasoning
                    </summary>
                    <div className="mt-2 whitespace-pre-wrap">
                      {analysis.classification.reasoning}
                    </div>
                  </details>
                </div>
              ) : (
                <div className="text-muted-foreground text-sm">Pending</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Coverage analysis</CardTitle>
            </CardHeader>
            <CardContent>
              {analysis.coverageAnalysis ? (
                <div className="space-y-2 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      className={cn(
                        analysis.coverageAnalysis.applicable
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-rose-100 text-rose-900",
                      )}
                    >
                      {analysis.coverageAnalysis.applicable
                        ? "Applicable"
                        : "Not applicable"}
                    </Badge>
                    <Badge variant="secondary">
                      {analysis.coverageAnalysis.coverageType}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                    <div>
                      <div className="text-muted-foreground">
                        Coverage amount
                      </div>
                      <div className="font-medium">
                        {analysis.coverageAnalysis.coverageAmount ?? "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Deductible</div>
                      <div className="font-medium">
                        {analysis.coverageAnalysis.deductible ?? "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Policy limits</div>
                      <div className="font-medium">
                        {analysis.coverageAnalysis.policyLimits
                          ? `${analysis.coverageAnalysis.policyLimits.annual ?? "—"} / ${analysis.coverageAnalysis.policyLimits.perIncident ?? "—"}`
                          : "—"}
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Covered perils</div>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {analysis.coverageAnalysis.coveredPerils.map((p, i) => (
                        <Badge
                          key={i}
                          variant="secondary"
                          className="bg-slate-100"
                        >
                          {p}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Exclusions</div>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {analysis.coverageAnalysis.exclusions.map((p, i) => (
                        <Badge
                          key={i}
                          variant="secondary"
                          className="bg-slate-100"
                        >
                          {p}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <details className="mt-1">
                    <summary className="text-muted-foreground cursor-pointer">
                      Reasoning
                    </summary>
                    <div className="mt-2 whitespace-pre-wrap">
                      {analysis.coverageAnalysis.reasoning}
                    </div>
                  </details>
                </div>
              ) : (
                <div className="text-muted-foreground text-sm">Pending</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Eligibility check</CardTitle>
            </CardHeader>
            <CardContent>
              {analysis.eligibilityCheck ? (
                <div className="space-y-2 text-sm">
                  <ul className="space-y-1">
                    {[
                      [
                        "Meets criteria",
                        analysis.eligibilityCheck.meets_criteria,
                      ],
                      [
                        "Policy active",
                        analysis.eligibilityCheck.policy_active,
                      ],
                      [
                        "Premium current",
                        analysis.eligibilityCheck.premium_current,
                      ],
                      [
                        "Timely notification",
                        analysis.eligibilityCheck.notification_timely,
                      ],
                      [
                        "Jurisdictional compliance",
                        analysis.eligibilityCheck.jurisdictional_compliance,
                      ],
                    ].map(([label, ok], i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span
                          className={cn(
                            "inline-block h-2.5 w-2.5 rounded-full",
                            ok ? "bg-emerald-500" : "bg-rose-500",
                          )}
                        />
                        <span className={cn(ok ? "" : "text-rose-600")}>
                          {label as string}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {analysis.eligibilityCheck.missing_requirements.length >
                    0 && (
                    <div>
                      <div className="text-muted-foreground">
                        Missing requirements
                      </div>
                      <div className="mt-1 flex flex-wrap gap-2">
                        {analysis.eligibilityCheck.missing_requirements.map(
                          (m, i) => (
                            <Badge
                              key={i}
                              variant="secondary"
                              className="bg-amber-100 text-amber-900"
                            >
                              {m}
                            </Badge>
                          ),
                        )}
                      </div>
                    </div>
                  )}
                  <details className="mt-1">
                    <summary className="text-muted-foreground cursor-pointer">
                      Reasoning
                    </summary>
                    <div className="mt-2 whitespace-pre-wrap">
                      {analysis.eligibilityCheck.reasoning}
                    </div>
                  </details>
                </div>
              ) : (
                <div className="text-muted-foreground text-sm">Pending</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Documentation review</CardTitle>
            </CardHeader>
            <CardContent>
              {analysis.documentationReview ? (
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-3">
                    <Badge
                      className={cn(
                        analysis.documentationReview.complete
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-amber-100 text-amber-900",
                      )}
                    >
                      {analysis.documentationReview.complete
                        ? "Complete"
                        : "Incomplete"}
                    </Badge>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Quality</span>
                      <div className="flex min-w-24 items-center gap-2">
                        <Progress
                          value={Math.round(
                            analysis.documentationReview.quality_score * 100,
                          )}
                        />
                        <span>
                          {Math.round(
                            analysis.documentationReview.quality_score * 100,
                          )}
                          %
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Consistency</span>
                      <div className="flex min-w-24 items-center gap-2">
                        <Progress
                          value={Math.round(
                            analysis.documentationReview.consistency_score *
                              100,
                          )}
                        />
                        <span>
                          {Math.round(
                            analysis.documentationReview.consistency_score *
                              100,
                          )}
                          %
                        </span>
                      </div>
                    </div>
                  </div>
                  {analysis.documentationReview.missing_documents.length >
                    0 && (
                    <div>
                      <div className="text-muted-foreground">
                        Missing documents
                      </div>
                      <div className="mt-1 flex flex-wrap gap-2">
                        {analysis.documentationReview.missing_documents.map(
                          (m, i) => (
                            <Badge
                              key={i}
                              variant="secondary"
                              className="bg-amber-100 text-amber-900"
                            >
                              {m}
                            </Badge>
                          ),
                        )}
                      </div>
                    </div>
                  )}
                  {analysis.documentationReview.authenticity_flags.length >
                    0 && (
                    <div>
                      <div className="text-muted-foreground">
                        Authenticity flags
                      </div>
                      <div className="mt-1 flex flex-wrap gap-2">
                        {analysis.documentationReview.authenticity_flags.map(
                          (m, i) => (
                            <Badge
                              key={i}
                              variant="secondary"
                              className="bg-rose-100 text-rose-900"
                            >
                              {m}
                            </Badge>
                          ),
                        )}
                      </div>
                    </div>
                  )}
                  <div>
                    <div className="text-muted-foreground">
                      Document types found
                    </div>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {analysis.documentationReview.document_types_found.map(
                        (m, i) => (
                          <Badge
                            key={i}
                            variant="secondary"
                            className="bg-slate-100"
                          >
                            {m}
                          </Badge>
                        ),
                      )}
                    </div>
                  </div>
                  <details className="mt-1">
                    <summary className="text-muted-foreground cursor-pointer">
                      Reasoning
                    </summary>
                    <div className="mt-2 whitespace-pre-wrap">
                      {analysis.documentationReview.reasoning}
                    </div>
                  </details>
                </div>
              ) : (
                <div className="text-muted-foreground text-sm">Pending</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Risk assessment</CardTitle>
            </CardHeader>
            <CardContent>
              {analysis.riskAssessment ? (
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Badge
                      className={cn(
                        analysis.riskAssessment.risk_level === "low" &&
                          "bg-emerald-100 text-emerald-900",
                        analysis.riskAssessment.risk_level === "medium" &&
                          "bg-amber-100 text-amber-900",
                        analysis.riskAssessment.risk_level === "high" &&
                          "bg-rose-100 text-rose-900",
                      )}
                    >
                      {analysis.riskAssessment.risk_level} risk
                    </Badge>
                    {analysis.riskAssessment.requires_investigation && (
                      <Badge className="bg-rose-100 text-rose-900">
                        Requires investigation
                      </Badge>
                    )}
                    <div className="ml-auto flex items-center gap-2">
                      <span className="text-muted-foreground">
                        Financial risk
                      </span>
                      <div className="flex min-w-24 items-center gap-2">
                        <Progress
                          value={Math.round(
                            analysis.riskAssessment.financial_risk_score * 100,
                          )}
                        />
                        <span>
                          {Math.round(
                            analysis.riskAssessment.financial_risk_score * 100,
                          )}
                          %
                        </span>
                      </div>
                    </div>
                  </div>
                  {analysis.riskAssessment.fraud_indicators.length > 0 && (
                    <div>
                      <div className="text-muted-foreground">
                        Fraud indicators
                      </div>
                      <div className="mt-1 flex flex-wrap gap-2">
                        {analysis.riskAssessment.fraud_indicators.map(
                          (m, i) => (
                            <Badge
                              key={i}
                              variant="secondary"
                              className="bg-rose-100 text-rose-900"
                            >
                              {m}
                            </Badge>
                          ),
                        )}
                      </div>
                    </div>
                  )}
                  {analysis.riskAssessment.behavioral_flags.length > 0 && (
                    <div>
                      <div className="text-muted-foreground">
                        Behavioral flags
                      </div>
                      <div className="mt-1 flex flex-wrap gap-2">
                        {analysis.riskAssessment.behavioral_flags.map(
                          (m, i) => (
                            <Badge
                              key={i}
                              variant="secondary"
                              className="bg-amber-100 text-amber-900"
                            >
                              {m}
                            </Badge>
                          ),
                        )}
                      </div>
                    </div>
                  )}
                  <details className="mt-1">
                    <summary className="text-muted-foreground cursor-pointer">
                      Reasoning
                    </summary>
                    <div className="mt-2 whitespace-pre-wrap">
                      {analysis.riskAssessment.reasoning}
                    </div>
                  </details>
                </div>
              ) : (
                <div className="text-muted-foreground text-sm">Pending</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Evidence extraction</CardTitle>
            </CardHeader>
            <CardContent>
              {analysis.evidenceExtraction ? (
                <div className="space-y-2 text-sm">
                  <div>
                    <div className="text-muted-foreground">
                      Supporting policy sections
                    </div>
                    <ul className="ml-4 list-disc">
                      {analysis.evidenceExtraction.supporting_policy_sections.map(
                        (s, i) => (
                          <li key={i}>{s}</li>
                        ),
                      )}
                    </ul>
                  </div>
                  <div>
                    <div className="text-muted-foreground">
                      Relevant claim details
                    </div>
                    <ul className="ml-4 list-disc">
                      {analysis.evidenceExtraction.relevant_claim_details.map(
                        (s, i) => (
                          <li key={i}>{s}</li>
                        ),
                      )}
                    </ul>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Key facts</div>
                    <ul className="ml-4 list-disc">
                      {analysis.evidenceExtraction.key_facts.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="text-muted-foreground">
                      Regulatory considerations
                    </div>
                    <ul className="ml-4 list-disc">
                      {analysis.evidenceExtraction.regulatory_considerations.map(
                        (s, i) => (
                          <li key={i}>{s}</li>
                        ),
                      )}
                    </ul>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Precedent cases</div>
                    <ul className="ml-4 list-disc">
                      {analysis.evidenceExtraction.precedent_cases.map(
                        (s, i) => (
                          <li key={i}>{s}</li>
                        ),
                      )}
                    </ul>
                  </div>
                  <details className="mt-1">
                    <summary className="text-muted-foreground cursor-pointer">
                      Reasoning
                    </summary>
                    <div className="mt-2 whitespace-pre-wrap">
                      {analysis.evidenceExtraction.reasoning}
                    </div>
                  </details>
                </div>
              ) : (
                <div className="text-muted-foreground text-sm">Pending</div>
              )}
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardContent className="text-muted-foreground py-6 text-sm">
            Analysis will appear here once processing starts.
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function DecisionBanner({ claim }: { claim: Doc<"claims"> }) {
  const analysis = claim.analysis;
  const decision = analysis?.decision ?? "pending";
  const confidence = Math.round((analysis?.confidence ?? 0) * 100);

  const decisionClasses: Record<string, string> = {
    approved: "from-emerald-500 to-teal-500",
    denied: "from-rose-500 to-orange-500",
    requires_review: "from-amber-500 to-yellow-500",
    pending: "from-neutral-500 to-neutral-500",
  };

  const badgeClasses: Record<string, string> = {
    approved: "bg-emerald-100 text-emerald-900",
    denied: "bg-rose-100 text-rose-900",
    requires_review: "bg-amber-100 text-amber-900",
    pending: "bg-white text-slate-900",
  };

  return (
    <Card
      className={cn(
        "overflow-hidden border-0",
        "bg-gradient-to-r",
        decisionClasses[decision],
      )}
    >
      <CardContent className="p-6">
        <div className="flex flex-col gap-4 text-white md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <Badge className={cn("uppercase", badgeClasses[decision])}>
                {decision.replace("_", " ")}
              </Badge>
              <span className="shrink-0 opacity-90">Claim status:</span>
              <Badge variant="secondary" className="text-slate-900">
                {claim.status}
              </Badge>
            </div>
            <div className="text-sm opacity-90">
              Last updated {new Date(claim.updatedAt).toLocaleString()}
            </div>
          </div>
          <div className="flex-1 rounded-md bg-white/90 p-4 text-slate-900 shadow">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Decision confidence</span>
              <span className="font-medium">{confidence}%</span>
            </div>
            <Progress value={confidence} />
            {analysis?.recommendations &&
              analysis.recommendations.length > 0 && (
                <ul className="mt-3 list-disc pl-5 text-sm">
                  {analysis.recommendations.slice(0, 3).map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
