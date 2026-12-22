import { BackendStatus } from "@/components/site/BackendStatus";
import { HeroActions } from "@/components/site/HeroActions";
import { CHANNELS, CHANNEL_META } from "@/lib/channels";
import { env } from "@/lib/env";

const TRIGGERS = ["Log in", "Log out", "Not logged in for 1 day", "Not logged in for 1 week", "Password reset", "Order placed"];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-12 px-6 py-16">
      <section className="space-y-6">
        <BackendStatus />
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          {env.siteName} <span className="text-primary">— book artists for your events</span>
        </h1>
        <p className="max-w-2xl text-lg text-muted">
          When something happens on this website — you log in, log out, book an artist or stay away for a
          while — we notify you on every channel the admin has switched on.
        </p>
        <HeroActions />
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-6">
          <h2 className="font-semibold">Triggers — what happens</h2>
          <ul className="mt-3 flex flex-wrap gap-2 text-sm">
            {TRIGGERS.map((t) => (
              <li key={t} className="rounded-full bg-slate-100 px-3 py-1 dark:bg-slate-800">
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-border bg-card p-6">
          <h2 className="font-semibold">Channels — how we reach you</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-3">
            {CHANNELS.map((channel) => {
              const { label, icon: Icon, accent } = CHANNEL_META[channel];
              return (
                <li key={channel} className="flex items-center gap-2 text-sm font-medium">
                  <Icon className={`h-5 w-5 ${accent}`} aria-hidden />
                  {label}
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-sm text-muted">
            The admin manages every message from one table: rows are triggers, columns are channels.
          </p>
        </div>
      </section>
    </main>
  );
}
