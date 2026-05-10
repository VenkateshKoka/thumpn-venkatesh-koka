"use client";

import { motion, useMotionValue, type MotionValue } from "motion/react";
import type { ListItem } from "@/data/events";

type Props = {
  data: ListItem;
  rowOffsetX?: MotionValue<number>;
};

export default function ListView({ data, rowOffsetX }: Props) {
  const fallback = useMotionValue(0);
  const x = rowOffsetX ?? fallback;

  return (
    <div className="relative flex h-full w-full select-none flex-col overflow-hidden rounded-3xl bg-zinc-900 p-4 shadow-2xl shadow-black/60 ring-1 ring-white/10">
      <motion.h3
        style={{ x }}
        className="px-2 pb-3 pt-1 text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-500"
      >
        {data.heading}
      </motion.h3>
      <div className="flex flex-1 flex-col gap-2">
        {data.rows.map((row) => (
          <motion.div
            key={row.id}
            style={{ x }}
            className="flex items-center gap-3 rounded-2xl bg-zinc-800/70 p-3 ring-1 ring-white/5"
          >
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${row.swatch} text-2xl shadow-lg shadow-black/40`}
            >
              {row.accent}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-zinc-100">{row.title}</div>
              <div className="mt-0.5 truncate text-[11px] uppercase tracking-wider text-zinc-500">
                {row.venue} · {row.date}
              </div>
            </div>
            <div className="text-zinc-600">›</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
