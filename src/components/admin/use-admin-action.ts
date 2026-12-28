"use client";

import { useActionState } from "react";

type FormState = { error: string | null; success?: boolean };

export function useAdminAction(
  action: (previous: unknown, form: FormData) => Promise<FormState>, initial: FormState,
) {
  return useActionState<FormState, FormData>(async (previous, form) => {
    try { return await action(previous, form); }
    catch {
      return { ...previous, success: false, error: "No se pudo confirmar el guardado. Comprueba tu conexión, recarga para revisar los datos y vuelve a iniciar sesión si es necesario." };
    }
  }, initial);
}
