export default function LandingPage() {
  return (
    <main
      id="main"
      className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center"
    >
      <p className="rounded-full border border-zinc-300 px-4 py-1.5 text-sm font-medium text-zinc-700">
        Simulated telemetry · seed 2026
      </p>
      <h1 className="text-5xl font-bold tracking-tight text-zinc-950">StadiumIQ</h1>
      <p className="max-w-xl text-lg leading-8 text-zinc-700">
        The AI nerve center for the FIFA World Cup 2026 Final at MetLife Stadium — dynamic crowd
        management, smart indoor navigation, real-time decision support and multilingual assistance.
      </p>
      <a
        href="/ops"
        className="rounded-lg bg-zinc-950 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-zinc-800"
      >
        Open Ops Command Center
      </a>
      <p className="max-w-xl text-sm text-zinc-600">
        Fan Companion and Volunteer Hub arrive in the next milestones.
      </p>
    </main>
  );
}
