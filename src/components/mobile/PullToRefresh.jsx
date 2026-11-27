import { useRef, useState } from "react";
import { ArrowDown, Loader2 } from "lucide-react";
import { useData } from "@/lib/DataContext";

const THRESHOLD = 60;
const MAX_PULL = 96;

// Native-style pull-to-refresh for the main scroll container. Inactive unless
// the page is scrolled all the way to the top.
export default function PullToRefresh({ children }) {
  const { reload } = useData();
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(null);

  const armed = () => !refreshing && startY.current !== null && window.scrollY <= 0;

  const handleTouchStart = (event) => {
    if (refreshing || event.touches.length !== 1 || window.scrollY > 0) {
      startY.current = null;
      return;
    }
    startY.current = event.touches[0].clientY;
  };

  const handleTouchMove = (event) => {
    if (!armed()) return;
    const delta = event.touches[0].clientY - startY.current;
    if (delta <= 0) {
      setPull(0);
      return;
    }
    setPull(Math.min(MAX_PULL, delta * 0.6));
  };

  const handleTouchEnd = async () => {
    const shouldRefresh = armed() && pull >= THRESHOLD;
    startY.current = null;
    if (!shouldRefresh) {
      setPull(0);
      return;
    }
    setRefreshing(true);
    setPull(THRESHOLD);
    try {
      await reload();
    } finally {
      setRefreshing(false);
      setPull(0);
    }
  };

  return (
    <div onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd} onTouchCancel={handleTouchEnd}>
      <div
        className="flex items-center justify-center overflow-hidden md:hidden"
        style={{ height: pull, opacity: pull > 0 ? 1 : 0 }}
        aria-hidden="true"
      >
        {refreshing ? (
          <Loader2 className="h-5 w-5 animate-spin text-[color:var(--neo-accent)]" />
        ) : (
          <ArrowDown
            className="h-5 w-5 text-[color:var(--neo-ink-soft)] transition-transform"
            style={{ transform: `rotate(${pull >= THRESHOLD ? 180 : 0}deg)` }}
          />
        )}
      </div>
      {children}
    </div>
  );
}