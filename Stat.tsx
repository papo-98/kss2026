export function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "primary" }) {
  const isPrimary = tone === "primary";
  return (
    <div
      className={
        isPrimary
          ? "rounded-[18px] bg-[#072F1F] p-5 text-white shadow-[0_10px_30px_rgba(11,19,15,0.06)]"
          : "rounded-[18px] border border-[#0B130F]/[0.06] bg-white p-5 text-[#0B130F] shadow-[0_2px_8px_rgba(11,19,15,0.02)]"
      }
    >
      <p
        className={
          isPrimary
            ? "text-[11px] font-bold tracking-[0.08em] text-[#B4F105] uppercase"
            : "text-[11px] font-bold tracking-[0.08em] text-[#6C7E75] uppercase"
        }
      >
        {label}
      </p>
      <p className="mt-2 text-2xl font-extrabold tracking-tight tabular-nums">{value}</p>
      {hint && (
        <p className={isPrimary ? "mt-1.5 text-xs font-medium text-white/70" : "mt-1.5 text-xs font-medium text-[#6C7E75]"}>
          {hint}
        </p>
      )}
    </div>
  );
}
