"use client";

import { Preloaded, usePreloadedQuery } from "convex/react";
import { api } from "~/convex/_generated/api";
import DashboardClient from "./DashboardClient";
import AdminDashboardClient from "./admin/AdminDashboardClient";

export default function DashboardSwitcherClient({
  mePreloaded,
  userClaimsPreloaded,
  adminLatestPreloaded,
  adminStatsPreloaded,
}: {
  mePreloaded: Preloaded<typeof api.users.getMe>;
  userClaimsPreloaded: Preloaded<typeof api.claims.getUserClaims>;
  adminLatestPreloaded?: Preloaded<
    typeof api.claims.getLatest10ClaimsWithTotalClaimsLength
  >;
  adminStatsPreloaded?: Preloaded<typeof api.claims.getProcessingStats>;
}) {
  const me = usePreloadedQuery(mePreloaded);
  if (me?.role === "admin" && adminLatestPreloaded && adminStatsPreloaded) {
    return (
      <AdminDashboardClient
        latestPreloaded={adminLatestPreloaded}
        statsPreloaded={adminStatsPreloaded}
      />
    );
  }
  return <DashboardClient preloadedClaims={userClaimsPreloaded} />;
}
