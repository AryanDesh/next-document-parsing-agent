"use client";

import { Preloaded, usePreloadedQuery } from "convex/react";
import { api } from "~/convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function ClaimDetailAdminClient({
  claimPreloaded,
  docsPreloaded,
}: {
  claimPreloaded: Preloaded<typeof api.claims.getClaimForAdmin>;
  docsPreloaded: Preloaded<typeof api.documents.getClaimDocuments>;
}) {
  const claim = usePreloadedQuery(claimPreloaded);
  const documents = usePreloadedQuery(docsPreloaded);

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
        <Badge>{claim.status}</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Claim details</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="whitespace-pre-wrap text-sm">
            {JSON.stringify(claim, null, 2)}
          </pre>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Documents</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="divide-y">
            {documents.map((d) => (
              <div
                key={d._id}
                className="flex items-center justify-between py-3"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{d.fileName}</div>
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
                No documents uploaded.
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
