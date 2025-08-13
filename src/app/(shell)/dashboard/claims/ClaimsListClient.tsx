"use client";

import Link from "next/link";
import { usePreloadedQuery, Preloaded } from "convex/react";
import { api } from "~/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ClaimsListClient({
  preloaded,
}: {
  preloaded: Preloaded<typeof api.claims.getUserClaims>;
}) {
  const data = usePreloadedQuery(preloaded);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Your claims</h1>
        <Button asChild>
          <Link href="/dashboard/claims/new">Create claim</Link>
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>All claims</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="divide-y">
            {data.map((c) => (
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
            {data.length === 0 ? (
              <div className="text-muted-foreground py-6 text-sm">
                You don&apos;t have any claims yet.
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
