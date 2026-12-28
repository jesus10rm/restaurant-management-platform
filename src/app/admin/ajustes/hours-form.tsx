"use client";

import { FormFeedback } from "@/components/admin/form-feedback";
import { useAdminAction } from "@/components/admin/use-admin-action";

import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { updateOpeningHours } from "./actions";
import type { getOpeningHoursByDay } from "@/lib/restaurant";

export function HoursForm({
  hoursByDay,
}: {
  hoursByDay: Awaited<ReturnType<typeof getOpeningHoursByDay>>;
}) {
  const [state, formAction, isPending] = useAdminAction(updateOpeningHours, {
    error: null,
    success: false,
  });

  const [closedDays, setClosedDays] = useState(() => hoursByDay.map(day => day.shifts.length === 0));

  return (
    <form
      key={JSON.stringify(hoursByDay)}
      action={formAction}
      className="space-y-6"
    >
      {hoursByDay.map((day) => {
        const [shift0, shift1] = day.shifts;
        return (
          <div
            key={day.dayOfWeek}
            className="grid gap-3 rounded-md border border-border p-4 sm:grid-cols-[120px_1fr_1fr]"
          >
            <input type="hidden" name={`day-${day.dayOfWeek}`} value="present" />
            <input type="hidden" name={`label-${day.dayOfWeek}-0`} value={shift0?.label ?? ""} />
            <input type="hidden" name={`label-${day.dayOfWeek}-1`} value={shift1?.label ?? ""} />
            <div className="flex items-center gap-2">
              <p className="font-medium text-foreground">{day.dayName}</p>
            </div>

            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">
                Turno 1
              </Label>
              <div className="flex gap-2">
                <Input
                  type="time"
                  name={`opens-${day.dayOfWeek}-0`}
                  aria-label={`${day.dayName}, turno 1: apertura`}
                  disabled={closedDays[day.dayOfWeek]}
                  defaultValue={shift0?.opens ?? ""}
                />
                <Input
                  type="time"
                  name={`closes-${day.dayOfWeek}-0`}
                  aria-label={`${day.dayName}, turno 1: cierre`}
                  disabled={closedDays[day.dayOfWeek]}
                  defaultValue={shift0?.closes ?? ""}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">
                Turno 2
              </Label>
              <div className="flex gap-2">
                <Input
                  type="time"
                  name={`opens-${day.dayOfWeek}-1`}
                  aria-label={`${day.dayName}, turno 2: apertura`}
                  disabled={closedDays[day.dayOfWeek]}
                  defaultValue={shift1?.opens ?? ""}
                />
                <Input
                  type="time"
                  name={`closes-${day.dayOfWeek}-1`}
                  aria-label={`${day.dayName}, turno 2: cierre`}
                  disabled={closedDays[day.dayOfWeek]}
                  defaultValue={shift1?.closes ?? ""}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-muted-foreground sm:col-span-3">
              <input
                type="checkbox"
                name={`closed-${day.dayOfWeek}`}
                checked={closedDays[day.dayOfWeek]}
                onChange={event => setClosedDays(previous => previous.map((value, index) => index === day.dayOfWeek ? event.target.checked : value))}
                className="size-4 accent-primary"
              />
              Cerrado todo el día
            </label>
          </div>
        );
      })}

      <FormFeedback error={state.error} pending={isPending} />
      {state.success && !state.error && !isPending && (
        <p role="status" className="text-sm text-primary">Horario guardado correctamente.</p>
      )}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Guardando..." : "Guardar horario"}
      </Button>
    </form>
  );
}
