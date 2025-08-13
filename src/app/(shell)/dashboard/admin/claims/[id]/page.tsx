import { convexAuthNextjsToken } from "@convex-dev/auth/nextjs/server";
import { preloadQuery } from "convex/nextjs";
import { api } from "~/convex/_generated/api";
import ClaimDetailAdminClient from "./ClaimDetailAdminClient";
import { Id } from "~/convex/_generated/dataModel";

export default async function AdminClaimDetailPage({
  params,
}: {
  params: Promise<{ id: Id<"claims"> }>;
}) {
  const { id } = await params;
  const token = await convexAuthNextjsToken();
  const preloadedClaim = await preloadQuery(
    api.claims.getClaimForAdmin,
    { claimId: id },
    { token },
  );
  const preloadedDocs = await preloadQuery(
    api.documents.getClaimDocuments,
    { claimId: id },
    { token },
  );
  return (
    <ClaimDetailAdminClient
      claimPreloaded={preloadedClaim}
      docsPreloaded={preloadedDocs}
    />
  );
}
