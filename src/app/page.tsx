import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 p-8">
      <h1 className="text-3xl font-semibold tracking-tight">
        Document Parsing Agent (Insurance Claim Processing)
      </h1>
      <p className="text-muted-foreground">
        Sign in to access your dashboard, create claims, upload documents, and
        track processing status in real time.
      </p>
      <div className="flex gap-3">
        <Button asChild>
          <Link href="/signin">Get started</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/dashboard">Go to dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
