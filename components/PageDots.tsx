"use client";

import { motion, useTransform, type MotionValue } from "motion/react";
import type { StackItem } from "@/data/events";

type Props = {
  items: StackItem[];
  indicator: MotionValue<number>;
};

const FILL_COLOR = "rgb(244, 244, 245)"; // zinc-100
const FILL_TRANSPARENT = "rgba(244, 244, 245, 0)";
const CIRCLE_INACTIVE = "rgb(63, 63, 70)"; // zinc-700
const BORDER_INACTIVE = "rgb(113, 113, 122)"; // zinc-500
const BORDER_ACTIVE = "rgb(244, 244, 245)"; // zinc-100

// Each dot derives its `fill` (0 → 1) from `indicator`. As the motion value
// glides from N to N+1 during commit, dot N's fill drops 1 → 0 while dot
// N+1's rises 0 → 1 in lockstep — no snap, no stagger.
function CardDot({ index, indicator }: { index: number; indicator: MotionValue<number> }) {
  const fill = useTransform(indicator, (val) => Math.max(0, 1 - Math.abs(val - index)));
  const backgroundColor = useTransform(fill, [0, 1], [CIRCLE_INACTIVE, FILL_COLOR]);
  return (
    <motion.span
      aria-hidden
      style={{ backgroundColor }}
      className="block h-2 w-2 rounded-full"
    />
  );
}

function ListDot({ index, indicator }: { index: number; indicator: MotionValue<number> }) {
  const fill = useTransform(indicator, (val) => Math.max(0, 1 - Math.abs(val - index)));
  const backgroundColor = useTransform(fill, [0, 1], [FILL_TRANSPARENT, FILL_COLOR]);
  const borderColor = useTransform(fill, [0, 1], [BORDER_INACTIVE, BORDER_ACTIVE]);
  return (
    <motion.span
      aria-hidden
      style={{ backgroundColor, borderColor }}
      className="block h-2.5 w-2.5 rotate-45 border"
    />
  );
}

export default function PageDots({ items, indicator }: Props) {
  return (
    <div className="flex items-center gap-2.5">
      {items.map((item, i) =>
        item.kind === "list" ? (
          <ListDot key={item.id} index={i} indicator={indicator} />
        ) : (
          <CardDot key={item.id} index={i} indicator={indicator} />
        ),
      )}
    </div>
  );
}
