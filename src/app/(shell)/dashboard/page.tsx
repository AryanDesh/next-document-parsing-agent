import { convexAuthNextjsToken } from "@convex-dev/auth/nextjs/server";
import { fetchQuery, preloadQuery } from "convex/nextjs";
import { Preloaded } from "convex/react";
import { api } from "~/convex/_generated/api";
import DashboardSwitcherClient from "./DashboardSwitcherClient";

export default async function DashboardPage() {
  const token = await convexAuthNextjsToken();
  const user = await fetchQuery(api.users.getMe);

  let preloadedLatest:
    | Preloaded<typeof api.claims.getLatest10ClaimsWithTotalClaimsLength>
    | undefined;
  let preloadedStats:
    | Preloaded<typeof api.claims.getProcessingStats>
    | undefined;

  if (user?.role === "admin") {
    preloadedLatest = await preloadQuery(
      api.claims.getLatest10ClaimsWithTotalClaimsLength,
      {},
      { token },
    );
    preloadedStats = await preloadQuery(
      api.claims.getProcessingStats,
      {},
      { token },
    );
  }

  const preloadedMe = await preloadQuery(api.users.getMe, {}, { token });
  const preloadedClaims = await preloadQuery(
    api.claims.getUserClaims,
    {},
    { token },
  );
  return (
    <DashboardSwitcherClient
      mePreloaded={preloadedMe}
      userClaimsPreloaded={preloadedClaims}
      adminLatestPreloaded={preloadedLatest}
      adminStatsPreloaded={preloadedStats}
    />
  );
}
