import React, { Children, useRef, useState, useEffect } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
export function Deck({
  children,
  size = 1,
  label = "Page",
  className = "",
  onPage,
  page,
  jump = false,
}) {
  const [current, set] = useState(0);
  const start = useRef(null),
    root = useRef();
  const slides = Children.toArray(children);
  const count = Math.ceil(slides.length / size);
  const n = Math.max(0, Math.min(page ?? current, count - 1));
  const change = onPage || set;
  useEffect(() => {
    if (n !== (page ?? current)) change(n);
  }, [n, count]);
  function turn(to) {
    if (to === n || to < 0 || to >= count) return;
    change(to);
    const dialog = root.current.closest("dialog");
    if (dialog) dialog.scrollTop = 0;
    else window.scrollTo(0, 0);
  }
  if (!count) return null;
  return (
    <div
      className="deck"
      ref={root}
      onTouchStart={(e) => {
        const el = e.target;
        start.current =
          e.touches.length === 1 &&
          el.closest(".deck") === root.current &&
          !el.closest("textarea")
            ? e.touches[0]
            : null;
      }}
      onTouchEnd={(e) => {
        const a = start.current,
          b = e.changedTouches[0];
        start.current = null;
        if (!a || !b) return;
        const dy = a.clientY - b.clientY;
        if (
          Math.abs(dy) > 55 &&
          Math.abs(dy) > 1.4 * Math.abs(a.clientX - b.clientX)
        )
          turn(n + Math.sign(dy));
      }}
    >
      {count > 1 && (
        <div className="paging">
          <button
            type="button"
            aria-label={"Previous " + label}
            disabled={!n}
            onClick={() => turn(n - 1)}
          >
            <ChevronDown />
            Prev
          </button>
          {jump ? (
            <select
              aria-label={"Jump to " + label}
              value={n}
              onChange={(e) => turn(+e.target.value)}
            >
              {Array.from({ length: count }, (_, i) => (
                <option key={i} value={i}>
                  {label} {i + 1} / {count}
                </option>
              ))}
            </select>
          ) : (
            <small aria-live="polite">
              {label} {n + 1} / {count}
            </small>
          )}
          <button
            type="button"
            aria-label={"Next " + label}
            disabled={n === count - 1}
            onClick={() => turn(n + 1)}
          >
            Next
            <ChevronUp />
          </button>
        </div>
      )}
      <div className={className} key={n}>
        {slides.slice(n * size, (n + 1) * size)}
      </div>
    </div>
  );
}
