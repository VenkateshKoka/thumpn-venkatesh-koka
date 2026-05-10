"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import {
  motion,
  useMotionValue,
  useTransform,
  animate,
  useReducedMotion,
  AnimatePresence,
  type MotionValue,
  type PanInfo,
} from "motion/react";
import EventCard from "./EventCard";
import ListView from "./ListView";
import PageDots from "./PageDots";
import { stackItems, type StackItem } from "@/data/events";

const PEEK_OFFSETS = [0, 7, 14];
const PEEK_SCALES = [1, 0.97, 0.94];
// Slot-incoming sits at the same rest position as slot-peek2 — visually a
// duplicate hidden behind it. Reason: with `transform-origin: right center`,
// any offset > CARD_RIGHT_INSET pushes the card's right edge (and its rounded
// corner) past the container clip, so the exposed right edge looks flat. By
// keeping right edges within the container we get rounded corners on every
// frame the card is visible (during the forward drag, as peek2 moves toward
// peek1's slot, the formerly-hidden incoming peeks out with a rounded corner
// already in place — no "flat → curve" transition).
const INCOMING_OFFSET = PEEK_OFFSETS[2];
const INCOMING_SCALE = PEEK_SCALES[2];
const CARD_RIGHT_INSET = PEEK_OFFSETS[2];

const COMMIT_THRESHOLD = 0.4;
const VELOCITY_THRESHOLD = 600;
const COMMIT_TWEEN = {
  type: "tween" as const,
  duration: 0.32,
  ease: [0.32, 0.72, 0, 1] as [number, number, number, number],
};
// Underdamped spring (ratio ≈ 0.41) — overshoots, ~2 visible oscillations.
// Gives the rubber-band feel for sub-threshold drags and for edge rubber-bands.
const SPRING_BACK = {
  type: "spring" as const,
  stiffness: 600,
  damping: 18,
  mass: 0.8,
};

const ROW_OFFSET = 16;
const REDUCED_FADE = 0.12;

type AnimationHandle = { stop: () => void };

function rubberBand(distance: number, dim: number) {
  if (distance <= 0 || dim <= 0) return 0;
  return (distance * dim) / (distance + dim);
}

function renderItem(item: StackItem, rowOffsetX?: MotionValue<number>) {
  if (item.kind === "card") return <EventCard data={item} />;
  return <ListView data={item} rowOffsetX={rowOffsetX} />;
}

type SlotKey = "top" | "prev" | "peek1" | "peek2" | "incoming";

export default function CardStack() {
  const [current, setCurrent] = useState(0);
  const [cardWidth, setCardWidth] = useState(360);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragX = useMotionValue(0);
  const dragStartX = useRef(0);
  const animationRef = useRef<AnimationHandle | null>(null);
  // Indicator drives the dot crossfade. We animate it in parallel with dragX
  // on commit (same tween, same duration), so the filled diamond glides with
  // the card instead of snapping after the slide finishes.
  const indicator = useMotionValue(0);
  const indicatorAnimRef = useRef<AnimationHandle | null>(null);
  const reducedMotion = useReducedMotion() ?? false;
  // Refs to each slot's DOM element. After a commit we write rest transforms
  // directly here instead of relying on motion's deferred render — see the
  // useLayoutEffect below for why.
  const slotsRef = useRef<Record<SlotKey, HTMLDivElement | null>>({
    top: null,
    prev: null,
    peek1: null,
    peek2: null,
    incoming: null,
  });
  const pendingResetRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current) return;
    const update = () => {
      const w = containerRef.current!.getBoundingClientRect().width;
      if (w > 0) setCardWidth(w);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // Symmetric telescoping transforms.
  // Forward  (dragX < 0): each layer drifts INWARD into the next-shallower slot.
  //   top exits left (1:1), peek1 → top, peek2 → peek1, incoming → peek2.
  // Backward (dragX > 0): each layer drifts OUTWARD into the next-deeper slot.
  //   prev slides in from left (1:1), top → peek1, peek1 → peek2, peek2 → incoming,
  //   old incoming exits right.
  // The key invariant: at dragX = ±cardWidth, each rendered card sits at the exact
  // position the *next* slot will occupy at rest, so the post-commit reshuffle is
  // visually seamless (no snap).
  const topX = useTransform(
    dragX,
    [-cardWidth, 0, cardWidth],
    [-cardWidth, 0, PEEK_OFFSETS[1]],
  );
  const topScale = useTransform(
    dragX,
    [-cardWidth, 0, cardWidth],
    [PEEK_SCALES[0], PEEK_SCALES[0], PEEK_SCALES[1]],
  );
  const peek1X = useTransform(
    dragX,
    [-cardWidth, 0, cardWidth],
    [PEEK_OFFSETS[0], PEEK_OFFSETS[1], PEEK_OFFSETS[2]],
  );
  const peek1Scale = useTransform(
    dragX,
    [-cardWidth, 0, cardWidth],
    [PEEK_SCALES[0], PEEK_SCALES[1], PEEK_SCALES[2]],
  );
  const peek2X = useTransform(
    dragX,
    [-cardWidth, 0, cardWidth],
    [PEEK_OFFSETS[1], PEEK_OFFSETS[2], INCOMING_OFFSET],
  );
  const peek2Scale = useTransform(
    dragX,
    [-cardWidth, 0, cardWidth],
    [PEEK_SCALES[1], PEEK_SCALES[2], INCOMING_SCALE],
  );
  // Incoming sits at the same x as peek2 across all dragX values. Locking it
  // here (instead of sliding off-screen on backward) means slot-incoming's
  // rounded shape always coincides with slot-peek2's, so peek2's corner-cut
  // wedge falls onto incoming's matching wedge — both transparent, page bg
  // behind. No leak of incoming's gradient through peek2's corners.
  const incomingX = useTransform(
    dragX,
    [-cardWidth, 0, cardWidth],
    [PEEK_OFFSETS[2], INCOMING_OFFSET, INCOMING_OFFSET],
  );
  const incomingScale = useTransform(
    dragX,
    [-cardWidth, 0, cardWidth],
    [PEEK_SCALES[2], INCOMING_SCALE, INCOMING_SCALE],
  );
  const prevX = useTransform(
    dragX,
    [-cardWidth, 0, cardWidth],
    [-cardWidth, -cardWidth, 0],
  );

  // Two row-offset motion values, keyed on what's actually in each slot
  // (rather than fixed indices) so multiple lists in a row work correctly.
  //
  // - rowOffsetTop: applied to slot-top when its content is a list. At rest:
  //   rows settled at 0. Backward drag tucks rows toward +ROW_OFFSET so that
  //   when the list slides into the list-behind position after commit, the
  //   row offset is already correct — no jump.
  // - rowOffsetBehind: applied to slot-list-behind. At rest: rows tucked at
  //   +ROW_OFFSET (the "ready to slide in" position). Forward drag settles
  //   rows toward 0 as the list rises into the top slot.
  const rowOffsetTop = useTransform(() => {
    if (reducedMotion) return 0;
    if (stackItems[current]?.kind !== "list") return 0;
    const x = dragX.get();
    if (x <= 0) return 0;
    const progress = Math.min(1, x / cardWidth);
    return ROW_OFFSET * progress;
  });
  const rowOffsetBehind = useTransform(() => {
    if (reducedMotion) return 0;
    if (stackItems[current + 1]?.kind !== "list") return 0;
    const x = dragX.get();
    if (x >= 0) return ROW_OFFSET;
    const progress = Math.min(1, -x / cardWidth);
    return ROW_OFFSET * (1 - progress);
  });
  // Constant offset for lists rendered at peek2 / incoming slots — they sit
  // behind the front of the deck, so their rows stay tucked at +ROW_OFFSET.
  // When the user swipes forward, such a list telescopes one slot inward
  // (peek2→peek1 or incoming→peek2) and the destination's resting row offset
  // is also +ROW_OFFSET, so no row movement is needed.
  const rowOffsetDeep = useTransform((): number => (reducedMotion ? 0 : ROW_OFFSET));

  const top = stackItems[current];
  const next1 = stackItems[current + 1];
  const next2 = stackItems[current + 2];
  const next3 = stackItems[current + 3];
  const prev = current > 0 ? stackItems[current - 1] : null;

  const canForward = current < stackItems.length - 1;
  const canBackward = current > 0;

  function onPanStart() {
    animationRef.current?.stop();
    indicatorAnimRef.current?.stop();
    dragStartX.current = dragX.get();
  }

  function onPan(_e: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) {
    let target = dragStartX.current + info.offset.x;
    // Rubber-band when the user drags into a forbidden direction.
    if (target < 0 && !canForward) {
      target = -rubberBand(-target, cardWidth);
    } else if (target > 0 && !canBackward) {
      target = rubberBand(target, cardWidth);
    }
    dragX.set(target);
  }

  // delta is the change to `current`: +1 for forward, -1 for backward.
  // Forward → top exits left (target = -cardWidth); backward → top exits right.
  function commit(delta: 1 | -1) {
    const newCurrent = current + delta;
    const target = -delta * cardWidth;
    const finalize = () => {
      pendingResetRef.current = true;
      setCurrent(newCurrent);
    };
    indicatorAnimRef.current?.stop();
    if (reducedMotion) {
      indicator.set(newCurrent);
      finalize();
    } else {
      indicatorAnimRef.current = animate(indicator, newCurrent, COMMIT_TWEEN);
      animationRef.current = animate(dragX, target, {
        ...COMMIT_TWEEN,
        onComplete: finalize,
      });
    }
  }

  // Why this exists: motion v12 schedules transform DOM updates via the frame
  // loop, so `dragX.set(0)` does NOT update the DOM synchronously. If we paired
  // it with `flushSync(setCurrent)` the browser would paint one frame with the
  // new content but the OLD (mid-swipe) transforms — the wrong card briefly
  // sitting at center. Instead, we let setCurrent batch normally and run a
  // layout effect after commit: it resets dragX (logical) and writes rest
  // transforms straight to the DOM via refs, all before the next paint.
  useLayoutEffect(() => {
    if (!pendingResetRef.current) return;
    pendingResetRef.current = false;
    dragX.set(0);
    const apply = (el: HTMLDivElement | null, x: number, scale: number) => {
      if (!el) return;
      const parts: string[] = [];
      if (x !== 0) parts.push(`translateX(${x}px)`);
      if (scale !== 1) parts.push(`scale(${scale})`);
      el.style.transform = parts.length ? parts.join(" ") : "";
    };
    const s = slotsRef.current;
    apply(s.top, 0, 1);
    apply(s.prev, -cardWidth, 1);
    apply(s.peek1, PEEK_OFFSETS[1], PEEK_SCALES[1]);
    apply(s.peek2, PEEK_OFFSETS[2], PEEK_SCALES[2]);
    apply(s.incoming, INCOMING_OFFSET, INCOMING_SCALE);
  }, [current, cardWidth, dragX]);

  function springBack() {
    if (reducedMotion) {
      dragX.set(0);
      indicator.set(current);
    } else {
      animationRef.current = animate(dragX, 0, SPRING_BACK);
      // If a previous commit was interrupted, indicator may be at a stale
      // target — glide it back to `current` so dots match the visible card.
      if (indicator.get() !== current) {
        indicatorAnimRef.current = animate(indicator, current, SPRING_BACK);
      }
    }
  }

  function onPanEnd(_e: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) {
    const x = dragX.get();
    const v = info.velocity.x;
    const passed = Math.abs(x) > cardWidth * COMMIT_THRESHOLD || Math.abs(v) > VELOCITY_THRESHOLD;

    if (x < 0 && passed && canForward) commit(1);
    else if (x > 0 && passed && canBackward) commit(-1);
    else springBack();
  }

  const slotBox: CSSProperties = {
    left: 0,
    right: CARD_RIGHT_INSET,
    transformOrigin: "right center",
  };

  return (
    <div className="flex w-full flex-col items-center gap-7">
      <div
        ref={containerRef}
        className="relative h-[440px] w-full max-w-[360px] overflow-hidden"
      >
        {prev && (
          <motion.div
            ref={(el) => { slotsRef.current.prev = el; }}
            key="slot-prev"
            className="absolute inset-y-0"
            style={{ ...slotBox, x: prevX, zIndex: 5 }}
          >
            {renderItem(prev)}
          </motion.div>
        )}
        {next3 && (
          <motion.div
            ref={(el) => { slotsRef.current.incoming = el; }}
            key="slot-incoming"
            className="absolute inset-y-0"
            style={{ ...slotBox, x: incomingX, scale: incomingScale, zIndex: 1 }}
          >
            {renderItem(next3, rowOffsetDeep)}
          </motion.div>
        )}
        {next2 && (
          <motion.div
            ref={(el) => { slotsRef.current.peek2 = el; }}
            key="slot-peek2"
            className="absolute inset-y-0"
            style={{ ...slotBox, x: peek2X, scale: peek2Scale, zIndex: 2 }}
          >
            {renderItem(next2, rowOffsetDeep)}
          </motion.div>
        )}
        {next1 && (
          <motion.div
            ref={(el) => { slotsRef.current.peek1 = el; }}
            key="slot-peek1"
            className="absolute inset-y-0"
            style={{ ...slotBox, x: peek1X, scale: peek1Scale, zIndex: 3 }}
          >
            {renderItem(next1, rowOffsetBehind)}
          </motion.div>
        )}
        <motion.div
          ref={(el) => { slotsRef.current.top = el; }}
          key="slot-top"
          className="absolute inset-y-0 cursor-grab active:cursor-grabbing"
          style={{ ...slotBox, x: topX, scale: topScale, zIndex: 4, touchAction: "none" }}
          onPanStart={onPanStart}
          onPan={onPan}
          onPanEnd={onPanEnd}
        >
          {reducedMotion ? (
            <AnimatePresence mode="sync" initial={false}>
              <motion.div
                key={top.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: REDUCED_FADE }}
                className="absolute inset-0"
              >
                {renderItem(top, rowOffsetTop)}
              </motion.div>
            </AnimatePresence>
          ) : (
            renderItem(top, rowOffsetTop)
          )}
        </motion.div>
      </div>
      <PageDots items={stackItems} indicator={indicator} />
    </div>
  );
}
