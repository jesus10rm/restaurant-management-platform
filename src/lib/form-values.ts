/** Missing means unchanged; an explicitly cleared nullable field means NULL. */
export function optionalFormValue(form: FormData, name: string) {
  if (!form.has(name)) return undefined;
  const value = form.get(name);
  return typeof value === "string" ? value.trim() || null : value;
}
