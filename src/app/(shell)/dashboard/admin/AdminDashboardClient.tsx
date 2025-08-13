"use client";

import { Preloaded, usePreloadedQuery } from "convex/react";
import { api } from "~/convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

export default function AdminDashboardClient({
  latestPreloaded,
  statsPreloaded,
}: {
  latestPreloaded: Preloaded<
    typeof api.claims.getLatest10ClaimsWithTotalClaimsLength
  >;
  statsPreloaded: Preloaded<typeof api.claims.getProcessingStats>;
}) {
  const latest = usePreloadedQuery(latestPreloaded);
  const stats = usePreloadedQuery(statsPreloaded);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Admin dashboard</h1>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Kpi title="Total claims" value={stats.total} />
        <Kpi title="Pending" value={stats.pending} />
        <Kpi
          title="Processing"
          value={
            stats.parsing_documents +
            stats.ingesting_data +
            stats.processing_claim
          }
        />
        <Kpi title="Requires review" value={stats.requires_review} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent claims</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {latest.latest10Claims.map((c) => (
                <TableRow key={c._id}>
                  <TableCell className="font-medium">
                    <Link href={`/dashboard/admin/claims/${c._id}`}>
                      {c.title}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge>{c.status}</Badge>
                  </TableCell>
                  <TableCell>
                    {new Date(c.createdAt).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function Kpi({ title, value }: { title: string; value: number }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-semibold">{value}</div>
      </CardContent>
    </Card>
  );
}
