import { BackendStatus } from "@/components/site/BackendStatus";
import { CHANNELS, CHANNEL_META } from "@/lib/channels";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-8 px-6 py-16">
      <div className="space-y-4">
        <BackendStatus />
        <h1 className="text-4xl font-semibold tracking-tight">StarClinch Notifications</h1>
        <p className="text-lg text-black/70 dark:text-white/70">
          When something happens on the website (log in, log out, inactivity, an order), we notify
          you on every channel the admin has switched on.
        </p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-3">
        {CHANNELS.map((channel) => {
          const { label, icon: Icon, accent } = CHANNEL_META[channel];
          return (
            <li
              key={channel}
              className="flex items-center gap-3 rounded-xl border border-black/10 p-4 dark:border-white/15"
            >
              <Icon className={`h-5 w-5 ${accent}`} aria-hidden />
              <span className="font-medium">{label}</span>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
