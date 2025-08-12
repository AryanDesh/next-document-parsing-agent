import { convexAuthNextjsToken } from "@convex-dev/auth/nextjs/server";
import { preloadQuery } from "convex/nextjs";
import { api } from "~/convex/_generated/api";
import PoliciesClient from "./PoliciesClient";

export default async function PoliciesPage() {
  const token = await convexAuthNextjsToken();
  const preloadedList = await preloadQuery(
    api.documents.getPolicyDocuments,
    {},
    { token },
  );
  const preloadedStats = await preloadQuery(
    api.documents.getPolicyProcessingStats,
    {},
    { token },
  );
  const preloadedSupported = await preloadQuery(
    api.documents.getSupportedFileTypes,
    {},
    { token },
  );
  return (
    <PoliciesClient
      listPreloaded={preloadedList}
      statsPreloaded={preloadedStats}
      supportedTypesPreloaded={preloadedSupported}
    />
  );
}
