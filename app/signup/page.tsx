"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { getAuthErrorMessage } from "@/lib/auth-errors";
import { useAuthStore } from "@/store/useAuthStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function SignupPage() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { data, error: err } = await supabase.auth.signUp({
        email,
        password,
      });
      if (err) throw err;
      setSession(data.user ?? null);
      router.replace("/dashboard");
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen min-h-[100dvh] flex-col items-center justify-center bg-background px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
      <div className="absolute left-4 right-4 top-4 flex items-center justify-between sm:left-6 sm:right-6 sm:top-6 lg:left-8 lg:right-8 lg:top-8">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground sm:text-sm">
          Home Assignment
        </span>
        <ThemeToggle />
      </div>

      <Card className="w-full max-w-[400px] sm:max-w-[420px] sm:rounded-xl sm:shadow-lg">
        <CardHeader className="space-y-2 pb-4 text-center sm:px-8 sm:pt-8 sm:pb-6">
          <CardTitle className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Sign up to Document OS
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground sm:text-base">
            Manage your files and chronology
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4 px-6 pb-6 sm:px-8 sm:pb-6">
            {error && (
              <div
                className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                role="alert"
              >
                {error}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                disabled={loading}
                className="h-11 sm:h-12"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
                disabled={loading}
                className="h-11 sm:h-12"
              />
              <p className="text-xs text-muted-foreground">
                At least 6 characters.
              </p>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4 px-6 pb-6 sm:px-8 sm:pb-8">
            <Button
              type="submit"
              className="h-11 w-full font-medium sm:h-12 sm:text-base"
              disabled={loading}
            >
              {loading ? "Creating account…" : "Sign up"}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link href="/login" className="text-primary underline-offset-4 hover:underline">
                Sign in
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
