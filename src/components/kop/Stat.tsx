export function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "primary" }) {
  return (
    <div className={tone === "primary" ? "rounded-xl bg-primary p-5 text-primary-foreground" : "rounded-xl border bg-card p-5"}>
      <p className={tone === "primary" ? "text-xs uppercase tracking-wider text-gold" : "text-xs uppercase tracking-wider text-muted-foreground"}>{label}</p>
      <p className="mt-2 font-display text-2xl">{value}</p>
      {hint && <p className={tone === "primary" ? "mt-1 text-xs text-primary-foreground/60" : "mt-1 text-xs text-muted-foreground"}>{hint}</p>}
    </div>
  );
}
