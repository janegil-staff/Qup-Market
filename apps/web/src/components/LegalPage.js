// apps/web/src/components/LegalPage.js
// Shared layout for terms, privacy and buyer protection pages
export default function LegalPage({ title, updated, intro, children }) {
  return (
    <article className="mx-auto max-w-2xl space-y-8 py-4">
      <header className="space-y-3 border-b border-frost pb-8">
        <h1 className="text-4xl font-extrabold">{title}</h1>
        {intro && <p className="text-lg text-slate">{intro}</p>}
        <p className="text-sm text-slate">Last updated {updated}</p>
      </header>
      <div className="legal space-y-8">{children}</div>
    </article>
  );
}

export function Section({ title, children }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="space-y-3 text-ink-soft [&_a]:underline [&_a]:underline-offset-4 [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-ink">
        {children}
      </div>
    </section>
  );
}
