export default function StorySection() {
  return (
    <section id="story" className="border-b border-[var(--color-border)] bg-[var(--color-ivory)] py-14 sm:py-20">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-14">
        {/* Left Heading Column */}
        <div className="space-y-4 lg:col-span-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-olive)]">
            Our Story
          </p>
          <h2 className="font-display font-semibold" style={{ fontSize: 'var(--text-h1)' }}>
            Slow dough, honest fire, zero shortcuts.
          </h2>
          <p className="text-sm leading-relaxed text-[var(--color-ink-muted)] sm:text-base">
            Forno &amp; Foglia began with a simple kitchen rule: treat delivery pizza with the
            same patience as a neighborhood trattoria.
          </p>
        </div>

        {/* Right Editorial Principles */}
        <div className="space-y-6 lg:col-span-7">
          <p className="text-base leading-relaxed text-[var(--color-ink)]">
            We mix stone-ground flour, sea salt, and wild starter each morning, then let the
            dough rest in cold trays for three days. When an order reaches the pass, each ball
            is pressed by hand—never rolled—so the rim blisters in the hearth while staying
            airy inside.
          </p>

          <div className="grid gap-6 border-t border-[var(--color-border)] pt-6 sm:grid-cols-3">
            <div>
              <h3 className="font-display text-lg font-semibold">01 · Patient Dough</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                72-hour cold fermentation builds natural aroma and a light, crisp crumb.
              </p>
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold">02 · Bright Pantry</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                Crushed plum tomatoes, fresh mozzarella, and crisp vegetables prepped daily.
              </p>
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold">03 · Vent-Boxed</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                Packed in breathable kraft boxes so steam escapes and the crust stays crisp.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
