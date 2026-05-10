import type { CardItem } from "@/data/events";

export default function EventCard({ data }: { data: CardItem }) {
  return (
    <div className="relative h-full w-full select-none overflow-hidden rounded-3xl bg-zinc-900 shadow-2xl shadow-black/60 ring-1 ring-white/10">
      <div className={`relative h-[62%] w-full rounded-t-3xl bg-gradient-to-br ${data.gradient}`}>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(255,255,255,0.25),transparent_60%)]" />
        <div className="absolute right-4 top-4 rounded-full bg-black/30 px-3 py-1 text-[11px] font-medium tracking-wide text-white backdrop-blur-md ring-1 ring-white/15">
          {data.badge}
        </div>
        <div className="absolute bottom-5 left-6 text-7xl drop-shadow-[0_8px_16px_rgba(0,0,0,0.35)]">
          {data.accent}
        </div>
      </div>
      <div className="flex h-[38%] flex-col justify-between px-6 py-5">
        <div>
          <h2 className="text-[1.55rem] font-semibold leading-tight tracking-tight text-zinc-50">
            {data.title}
          </h2>
          <p className="mt-1 text-sm text-zinc-400">{data.subtitle}</p>
        </div>
        <div className="text-[11px] uppercase tracking-[0.14em] text-zinc-500">
          {data.venue} · {data.date}
        </div>
      </div>
    </div>
  );
}
