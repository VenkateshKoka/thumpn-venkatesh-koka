import CardStack from "@/components/CardStack";

export default function Home() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-10 px-6 py-12">
      <div className="flex flex-col items-center gap-1.5 text-center">
        <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-zinc-500">
          From your assistant
        </span>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">
          Events for you tonight
        </h1>
      </div>
      <CardStack />
    </main>
  );
}
