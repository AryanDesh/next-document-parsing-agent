import { ReactNode } from "react";
import { Separator } from "@/components/ui/separator";
import { preloadQuery } from "convex/nextjs";
import { api } from "~/convex/_generated/api";
import { convexAuthNextjsToken } from "@convex-dev/auth/nextjs/server";
import Header from "./Header";

export default async function ShellLayout({
  children,
}: {
  children: ReactNode;
}) {
  const token = await convexAuthNextjsToken();
  const preloadedMe = await preloadQuery(api.users.getMe, {}, { token });

  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <Header preloadedMe={preloadedMe} />
      <Separator />
      <main className="mx-auto w-full max-w-6xl flex-1 p-6">{children}</main>
    </div>
  );
}
