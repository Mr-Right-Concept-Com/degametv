type AdminModuleUnavailableProps = {
  title: string;
  summary: string;
  requiredCapabilities: string[];
};

export function AdminModuleUnavailable({ title, summary, requiredCapabilities }: AdminModuleUnavailableProps) {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 p-4 md:p-6" aria-labelledby="admin-module-title">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Admin release control</p>
        <h1 id="admin-module-title" className="text-2xl font-semibold tracking-tight">{title}</h1>
      </header>
      <section className="rounded-xl border border-border bg-card p-5" role="status" aria-live="polite">
        <h2 className="text-base font-semibold">Module not released</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{summary}</p>
        <div className="mt-5">
          <h3 className="text-sm font-medium">Release requirements</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {requiredCapabilities.map((capability) => <li key={capability}>{capability}</li>)}
          </ul>
        </div>
        <p className="mt-5 text-xs text-muted-foreground">No sample records, simulated metrics, or non-operational controls are displayed.</p>
      </section>
    </main>
  );
}
