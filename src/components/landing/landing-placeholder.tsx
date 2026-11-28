import Link from "next/link";

export function LandingPlaceholder() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
      <p className="mb-5 font-semibold tracking-wide text-blue-800">TURNOVER / HACKATHON BUILD</p>
      <h1 className="max-w-3xl text-4xl font-bold leading-tight sm:text-6xl">
        A clearer plan for your rental properties.
      </h1>
      <p className="mt-6 max-w-2xl text-lg text-slate-700">
        We’re building a voice-powered way to compare rental opportunities and
        plan property improvements around your budget.
      </p>
      <Link
        className="mt-8 w-fit rounded-lg bg-blue-800 px-6 py-3 font-semibold text-white hover:bg-blue-900"
        href="/dashboard"
      >
        Open workspace
      </Link>
      <p className="mt-8 text-sm text-slate-600">
        Project foundation only. Property analysis and voice integration are not connected yet.
      </p>
    </main>
  );
}
