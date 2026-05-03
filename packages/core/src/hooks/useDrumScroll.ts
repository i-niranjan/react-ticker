import { useState, useRef, useCallback, useEffect } from "react";

export interface DrumScrollOptions {
  /** All valid values for this drum */
  items: (string | number)[];
  /** Currently selected index */
  selectedIndex: number;
  /** Called when the selected index changes */
  onChange: (index: number) => void;
  /** Height of each item in px. Defaults to 44. */
  itemHeight?: number;
}

export interface DrumScrollReturn {
  /** The index currently visually centered (may differ from selectedIndex mid-drag) */
  activeIndex: number;
  /** CSS transform translateY value to apply to the drum track */
  translateY: number;
  /** Attach to the scroll container's onPointerDown */
  onPointerDown: (e: React.PointerEvent) => void;
  /** Whether the drum is currently being dragged */
  isDragging: boolean;
}

/**
 * Handles the scroll physics for a drum/spinner picker.
 * Provides momentum, snap-to-item, and wrapping.
 */
export function useDrumScroll({
  items,
  selectedIndex,
  onChange,
  itemHeight = 44,
}: DrumScrollOptions): DrumScrollReturn {
  const count = items.length;

  // translateY: 0 means first item centered. Negative = scroll up (toward end of list).
  // Center offset: we want selectedIndex=0 to be in the middle of the visible window.
  // The container shows 5 items (2 above, selected, 2 below), so center = -selectedIndex * itemHeight.
  const indexToY = useCallback(
    (idx: number) => -idx * itemHeight,
    [itemHeight],
  );

  const [translateY, setTranslateY] = useState(() => indexToY(selectedIndex));
  const [isDragging, setIsDragging] = useState(false);
  const [activeIndex, setActiveIndex] = useState(selectedIndex);

  // Keep translateY in sync when selectedIndex changes externally
  useEffect(() => {
    if (!isDragging) {
      setTranslateY(indexToY(selectedIndex));
      setActiveIndex(selectedIndex);
    }
  }, [selectedIndex, isDragging, indexToY]);

  const dragRef = useRef({
    startY: 0,
    startTranslateY: 0,
    lastY: 0,
    lastTime: 0,
    velocity: 0,
    animFrame: 0,
  });

  const yToIndex = useCallback(
    (y: number): number => {
      const raw = Math.round(-y / itemHeight);
      // Wrap within bounds
      return ((raw % count) + count) % count;
    },
    [itemHeight, count],
  );

  const snapTo = useCallback(
    (targetIndex: number) => {
      const finalIndex = ((targetIndex % count) + count) % count;
      setTranslateY(indexToY(finalIndex));
      setActiveIndex(finalIndex);
      onChange(finalIndex);
    },
    [count, indexToY, onChange],
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      cancelAnimationFrame(dragRef.current.animFrame);

      dragRef.current = {
        startY: e.clientY,
        startTranslateY: translateY,
        lastY: e.clientY,
        lastTime: performance.now(),
        velocity: 0,
        animFrame: 0,
      };
      setIsDragging(true);

      const onMove = (ev: PointerEvent) => {
        const now = performance.now();
        const dy = ev.clientY - dragRef.current.lastY;
        const dt = now - dragRef.current.lastTime;

        dragRef.current.velocity = dt > 0 ? dy / dt : 0;
        dragRef.current.lastY = ev.clientY;
        dragRef.current.lastTime = now;

        const delta = ev.clientY - dragRef.current.startY;
        const rawY = dragRef.current.startTranslateY + delta;
        // Clamp to valid range with rubber-band feel at edges
        const minY = indexToY(count - 1);
        const maxY = indexToY(0);
        const clamped = Math.min(
          maxY + itemHeight / 2,
          Math.max(minY - itemHeight / 2, rawY),
        );

        setTranslateY(clamped);
        setActiveIndex(yToIndex(clamped));
      };

      const onUp = () => {
        setIsDragging(false);
        e.currentTarget?.releasePointerCapture?.(e.pointerId);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);

        // Momentum: continue scrolling with velocity, then snap
        let vel = dragRef.current.velocity * 15; // scale factor
        let currentY = translateY;

        const animate = () => {
          vel *= 0.88; // friction
          currentY += vel;

          if (Math.abs(vel) < 0.5) {
            snapTo(yToIndex(currentY));
            return;
          }

          setTranslateY(currentY);
          setActiveIndex(yToIndex(currentY));
          dragRef.current.animFrame = requestAnimationFrame(animate);
        };

        dragRef.current.animFrame = requestAnimationFrame(animate);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [translateY, count, indexToY, yToIndex, snapTo, itemHeight],
  );

  return {
    activeIndex,
    translateY,
    onPointerDown,
    isDragging,
  };
}
