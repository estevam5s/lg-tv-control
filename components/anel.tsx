/** Anel de progresso com o número no meio. */
export function Anel({ parte, children, alerta }: { parte: number; children: React.ReactNode; alerta?: boolean }) {
  const c = 2 * Math.PI * 88;
  return (
    <div className="relative mx-auto aspect-square w-full max-w-56">
      <svg viewBox="0 0 200 200" className="-rotate-90" aria-hidden>
        <circle cx="100" cy="100" r="88" fill="none" stroke="var(--color-raised)" strokeWidth="12" />
        <circle cx="100" cy="100" r="88" fill="none" stroke={alerta ? "var(--color-bad)" : "var(--color-accent)"} strokeWidth="12" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0.001, Math.min(1, parte)))} className="tv-anel" />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">{children}</div>
    </div>
  );
}
