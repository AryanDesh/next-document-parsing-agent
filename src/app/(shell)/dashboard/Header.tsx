"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Preloaded, usePreloadedQuery } from "convex/react";
import { api } from "~/convex/_generated/api";
import { useAuthActions } from "@convex-dev/auth/react";
import { usePathname } from "next/navigation";

export default function Header({
  preloadedMe,
}: {
  preloadedMe: Preloaded<typeof api.users.getMe>;
}) {
  const me = usePreloadedQuery(preloadedMe);
  const { signOut } = useAuthActions();
  const pathname = usePathname();

  const isDashboard = pathname === "/dashboard";
  const isClaims = pathname.startsWith("/dashboard/claims");
  const isPolicies = pathname.startsWith("/dashboard/policies");

  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-6xl items-center justify-between p-4">
        <Link href="/dashboard" className="font-semibold">
          {me?.role === "admin" ? "Admin" : "Claims"}
        </Link>
        <nav className="flex items-center gap-2">
          <Button asChild variant={isDashboard ? "secondary" : "ghost"}>
            <Link
              href="/dashboard"
              aria-current={isDashboard ? "page" : undefined}
            >
              Dashboard
            </Link>
          </Button>
          {me?.role === "admin" ? (
            <Button asChild variant={isPolicies ? "secondary" : "ghost"}>
              <Link
                href="/dashboard/policies"
                aria-current={isPolicies ? "page" : undefined}
              >
                Policies
              </Link>
            </Button>
          ) : (
            <Button asChild variant={isClaims ? "secondary" : "ghost"}>
              <Link
                href="/dashboard/claims"
                aria-current={isClaims ? "page" : undefined}
              >
                Claims
              </Link>
            </Button>
          )}
          {me ? (
            <Button variant="outline" onClick={() => void signOut()}>
              Sign out
            </Button>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
