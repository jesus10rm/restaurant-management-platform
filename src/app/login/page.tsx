import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Logo } from "@/components/site/logo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Acceso restaurante",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const params = await searchParams;

  return (
    <main className="flex min-h-svh flex-1 items-center justify-center bg-secondary/40 px-4 py-8">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <Link href="/" className="inline-block">
            <Logo className="h-9 w-auto" />
          </Link>
          <h1 className="pt-2 text-xl font-medium">
            Panel de administración
          </h1>
        </CardHeader>
        <CardContent>
          <LoginForm callbackUrl={params.callbackUrl ?? "/admin"} />
        </CardContent>
      </Card>
    </main>
  );
}
