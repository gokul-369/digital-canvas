import { motion, useMotionValue, animate } from "motion/react";
import { useEffect, useMemo, useRef } from "react";
import { prefersReducedMotion } from "../../utils/threePerf";

function ScrollingRow({
  children,
  direction = "left",
  speed = 25,
}: {
  children: React.ReactNode;
  direction?: "left" | "right";
  speed?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const controls = useRef<ReturnType<typeof animate> | null>(null);
  const isHoveredRef = useRef(false);
  const reducedMotion = useMemo(() => prefersReducedMotion(), []);

  useEffect(() => {
    if (reducedMotion) return;
    const element = containerRef.current;
    if (!element) return;

    let isVisible = true;

    const startAnimation = () => {
      const width = element.scrollWidth / 2;
      if (!width) return;

      const from = direction === "left" ? 0 : -width;
      const to = direction === "left" ? -width : 0;

      x.set(from);

      controls.current?.stop();

      controls.current = animate(x, [from, to], {
        ease: "linear",
        duration: speed,
        repeat: Infinity,
      });

      if (!isVisible || isHoveredRef.current || document.hidden) {
        controls.current?.pause();
      }
    };

    startAnimation();

    const resizeObserver = new ResizeObserver(() => {
      startAnimation();
    });

    resizeObserver.observe(element);

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible && !isHoveredRef.current && !document.hidden) {
          controls.current?.play();
        } else {
          controls.current?.pause();
        }
      },
      { threshold: 0.02 },
    );

    intersectionObserver.observe(element);

    const onVisibilityChange = () => {
      if (document.hidden) {
        controls.current?.pause();
      } else if (isVisible && !isHoveredRef.current) {
        controls.current?.play();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      controls.current?.stop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
    };
  }, [direction, speed, x, reducedMotion]);

  return (
    <div className="relative py-4 w-full overflow-hidden">
      <motion.div
        ref={containerRef}
        className="flex gap-6"
        style={{
          x,
          width: "max-content",
          willChange: reducedMotion ? "auto" : "transform",
        }}
        onMouseEnter={() => {
          isHoveredRef.current = true;
          controls.current?.pause();
        }}
        onMouseLeave={() => {
          isHoveredRef.current = false;
          controls.current?.play();
        }}
      >
        {children}
        {children}
      </motion.div>
    </div>
  );
}

export default ScrollingRow;
