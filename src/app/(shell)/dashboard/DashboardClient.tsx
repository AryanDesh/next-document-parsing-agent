"use client";

import Link from "next/link";
import { usePreloadedQuery, Preloaded } from "convex/react";
import { api } from "~/convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function DashboardClient({
  preloadedClaims,
}: {
  preloadedClaims: Preloaded<typeof api.claims.getUserClaims>;
}) {
  const claimsData = usePreloadedQuery(preloadedClaims);

  const total = claimsData.length;
  const byStatus = claimsData.reduce<Record<string, number>>((acc, c) => {
    acc[c.status] = (acc[c.status] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <Button asChild>
          <Link href="dashboard/claims/new">Create claim</Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Total claims</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{total}</div>
          </CardContent>
        </Card>
        {Object.entries(byStatus).map(([status, count]) => (
          <Card key={status}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Badge variant="secondary">{status}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-semibold">{count}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent claims</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="divide-y">
            {claimsData.slice(0, 10).map((c) => (
              <Link
                key={c._id}
                href={`/dashboard/claims/${c._id}`}
                className="flex items-center justify-between py-3 hover:opacity-90"
              >
                <div className="flex min-w-0 flex-col">
                  <div className="truncate font-medium">{c.title}</div>
                  <div className="text-muted-foreground truncate text-sm">
                    {new Date(c.updatedAt).toLocaleString()}
                  </div>
                </div>
                <Badge>{c.status}</Badge>
              </Link>
            ))}
            {claimsData.length === 0 ? (
              <div className="text-muted-foreground py-6 text-sm">
                No claims yet. Create your first claim to get started.
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
