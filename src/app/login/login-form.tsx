"use client";

import { FormFeedback } from "@/components/admin/form-feedback";
import { useActionState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { authenticate } from "./actions";

export function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const [error, formAction, isPending] = useActionState(
    authenticate,
    undefined
  );

  return (
    <form aria-busy={isPending} action={formAction} className="space-y-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Contraseña</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>

      <FormFeedback error={error} pending={isPending} />

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? "Accediendo..." : "Acceder"}
      </Button>
    </form>
  );
}
