import { convexAuthNextjsToken } from "@convex-dev/auth/nextjs/server";
import { preloadQuery } from "convex/nextjs";
import { redirect } from "next/navigation";
import { api } from "~/convex/_generated/api";
import { Id } from "~/convex/_generated/dataModel";
import ClaimDetailClient from "./ClaimDetailClient";

export default async function ClaimDetailPage({
  params,
}: {
  params: Promise<{ id: Id<"claims"> }>;
}) {
  const { id } = await params;
  const token = await convexAuthNextjsToken();

  try {
    const preloadedClaim = await preloadQuery(
      api.claims.getClaimWithAuth,
      { claimId: id },
      { token },
    );
    const preloadedDocs = await preloadQuery(
      api.documents.getClaimDocuments,
      { claimId: id },
      { token },
    );

    return (
      <ClaimDetailClient
        claimPreloaded={preloadedClaim}
        docsPreloaded={preloadedDocs}
      />
    );
  } catch {
    redirect("/dashboard/claims");
  }
}
