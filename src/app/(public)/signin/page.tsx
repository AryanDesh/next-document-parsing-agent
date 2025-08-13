"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useAuthActions } from "@convex-dev/auth/react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SignInPage() {
  const { signIn } = useAuthActions();
  const [loading, setLoading] = useState(false);

  async function handleSubmit(form: HTMLFormElement) {
    setLoading(true);
    try {
      const formData = new FormData(form);
      await signIn("password", formData);
      toast.success("Signed in");
    } catch {
      toast.error("Invalid email or password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 items-center p-6">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Welcome back</CardTitle>
          <CardDescription>Sign in or create your account</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="signIn" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="signIn">Sign in</TabsTrigger>
              <TabsTrigger value="signUp">Sign up</TabsTrigger>
              <TabsTrigger value="reset">Reset</TabsTrigger>
            </TabsList>
            <TabsContent value="signIn" className="mt-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.target as HTMLFormElement;
                  handleSubmit(form);
                }}
                className="space-y-4"
              >
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    required
                  />
                </div>
                <input type="hidden" name="flow" value="signIn" />
                <Button disabled={loading} className="w-full" type="submit">
                  {loading ? "Signing in..." : "Sign in"}
                </Button>
              </form>
            </TabsContent>
            <TabsContent value="signUp" className="mt-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.target as HTMLFormElement;
                  handleSubmit(form);
                }}
                className="space-y-4"
              >
                <div className="space-y-2">
                  <Label htmlFor="name">Name (optional)</Label>
                  <Input id="name" name="name" type="text" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email2">Email</Label>
                  <Input id="email2" name="email" type="email" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password2">Password</Label>
                  <Input
                    id="password2"
                    name="password"
                    type="password"
                    required
                  />
                </div>
                <input type="hidden" name="flow" value="signUp" />
                <Button disabled={loading} className="w-full" type="submit">
                  {loading ? "Creating account..." : "Create account"}
                </Button>
              </form>
            </TabsContent>
            <TabsContent value="reset" className="mt-4">
              <ResetForm onSubmit={handleSubmit} loading={loading} />
            </TabsContent>
          </Tabs>

          <div className="text-muted-foreground mt-6 text-center text-sm">
            <Link href="/">Back to home</Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ResetForm({
  onSubmit,
  loading,
}: {
  onSubmit: (form: HTMLFormElement) => Promise<void>;
  loading: boolean;
}) {
  const [step, setStep] = useState<"request" | { email: string }>("request");
  return step === "request" ? (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget as HTMLFormElement;
        onSubmit(form).then(() =>
          setStep({ email: (new FormData(form).get("email") as string) || "" }),
        );
      }}
      className="space-y-4"
    >
      <div className="space-y-2">
        <Label htmlFor="email-reset">Email</Label>
        <Input id="email-reset" name="email" type="email" required />
      </div>
      <input type="hidden" name="flow" value="reset" />
      <Button disabled={loading} className="w-full" type="submit">
        {loading ? "Sending code..." : "Send code"}
      </Button>
    </form>
  ) : (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget as HTMLFormElement;
        onSubmit(form);
      }}
      className="space-y-4"
    >
      <div className="space-y-2">
        <Label htmlFor="code">Code</Label>
        <Input id="code" name="code" type="text" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="newPassword">New password</Label>
        <Input id="newPassword" name="newPassword" type="password" required />
      </div>
      <input type="hidden" name="email" value={step.email} />
      <input type="hidden" name="flow" value="reset-verification" />
      <Button disabled={loading} className="w-full" type="submit">
        {loading ? "Resetting..." : "Reset password"}
      </Button>
      <div className="text-center text-sm">
        <Button variant="link" type="button" onClick={() => setStep("request")}>
          Back
        </Button>
      </div>
    </form>
  );
}
