import { convexAuthNextjsToken } from "@convex-dev/auth/nextjs/server";
import { preloadQuery } from "convex/nextjs";
import { api } from "~/convex/_generated/api";
import ClaimsListClient from "./ClaimsListClient";

export default async function ClaimsListPage() {
  const token = await convexAuthNextjsToken();
  const preloaded = await preloadQuery(api.claims.getUserClaims, {}, { token });
  return <ClaimsListClient preloaded={preloaded} />;
}
