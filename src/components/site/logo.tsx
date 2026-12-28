export function Logo({ className }: { className?: string; priority?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap font-heading text-xl font-semibold tracking-tight ${className ?? ""}`}>
      Bistro <span className="text-primary">Demo</span>
    </span>
  );
}
