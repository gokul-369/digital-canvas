import { motion, type Transition, type Easing } from "motion/react";
import {
  useEffect,
  useRef,
  useState,
  useMemo,
  useCallback,
  type ReactNode,
  Children,
  isValidElement,
} from "react";
import { prefersReducedMotion } from "../../utils/threePerf";

type BlurTextProps = {
  text?: string;
  delay?: number;
  className?: string;
  animateBy?: "words" | "letters" | "tags";
  direction?: "top" | "bottom";
  threshold?: number;
  rootMargin?: string;
  animationFrom?: Record<string, string | number>;
  animationTo?: Array<Record<string, string | number>>;
  easing?: Easing | Easing[];
  onAnimationComplete?: () => void;
  stepDuration?: number;
  children?: ReactNode;
};

const buildKeyframes = (
  from: Record<string, string | number>,
  steps: Array<Record<string, string | number>>,
): Record<string, Array<string | number>> => {
  const keys = new Set<string>([
    ...Object.keys(from),
    ...steps.flatMap((s) => Object.keys(s)),
  ]);

  const keyframes: Record<string, Array<string | number>> = {};
  keys.forEach((k) => {
    keyframes[k] = [from[k], ...steps.map((s) => s[k])];
  });
  return keyframes;
};

const BlurText: React.FC<BlurTextProps> = ({
  text = "",
  delay = 200,
  className = "",
  animateBy = "words",
  direction = "top",
  threshold = 0.1,
  rootMargin = "0px",
  animationFrom,
  animationTo,
  easing = (t: number) => t,
  onAnimationComplete,
  stepDuration = 0.35,
  children,
}) => {
  const reducedMotion = useMemo(() => prefersReducedMotion(), []);
  const [inView, setInView] = useState(reducedMotion);
  const [completed, setCompleted] = useState(reducedMotion);
  const ref = useRef<HTMLDivElement>(null);

  const handleComplete = useCallback(() => {
    setCompleted(true);
    onAnimationComplete?.();
  }, [onAnimationComplete]);

  useEffect(() => {
    if (reducedMotion || !ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.unobserve(ref.current as Element);
        }
      },
      { threshold, rootMargin },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [threshold, rootMargin, reducedMotion]);

  const defaultFrom = useMemo(
    () =>
      direction === "top"
        ? { filter: "blur(10px)", opacity: 0, y: -50 }
        : { filter: "blur(10px)", opacity: 0, y: 50 },
    [direction],
  );

  const defaultTo = useMemo(
    () => [
      {
        filter: "blur(5px)",
        opacity: 0.5,
        y: direction === "top" ? 5 : -5,
      },
      { filter: "blur(0px)", opacity: 1, y: 0 },
    ],
    [direction],
  );

  const fromSnapshot = animationFrom ?? defaultFrom;
  const toSnapshots = animationTo ?? defaultTo;

  const stepCount = toSnapshots.length + 1;
  const totalDuration = stepDuration * (stepCount - 1);
  const times = Array.from({ length: stepCount }, (_, i) =>
    stepCount === 1 ? 0 : i / (stepCount - 1),
  );

  const animateKeyframes = buildKeyframes(fromSnapshot, toSnapshots);

  // === TAG MODE ===
  if (animateBy === "tags" && children) {
    const childArray = Children.toArray(children).filter(isValidElement);

    return (
      <div ref={ref} className={`blur-text ${className}`}>
        {childArray.map((child, index) => {
          const spanTransition: Transition = reducedMotion
            ? { duration: 0 }
            : {
                duration: totalDuration,
                times,
                delay: (index * delay) / 1000, // <— stagger
                ease: easing,
              };

          return (
            <motion.span
              key={index}
              initial={reducedMotion ? false : fromSnapshot}
              animate={inView ? animateKeyframes : fromSnapshot}
              transition={spanTransition}
              onAnimationComplete={
                index === childArray.length - 1 ? handleComplete : undefined
              }
              style={{
                display: "inline-block",
                willChange: inView && !completed ? "transform, opacity" : "auto",
              }}
            >
              {child}
            </motion.span>
          );
        })}
      </div>
    );
  }

  // === ORIGINAL TEXT MODE ===
  const elements = animateBy === "words" ? text.split(" ") : text.split("");

  return (
    <p ref={ref} className={`blur-text ${className} flex flex-wrap`}>
      {elements.map((segment, index) => {
        const spanTransition: Transition = reducedMotion
          ? { duration: 0 }
          : {
              duration: totalDuration,
              times,
              delay: (index * delay) / 1000,
              ease: easing,
            };

        return (
          <motion.span
            key={index}
            initial={reducedMotion ? false : fromSnapshot}
            animate={inView ? animateKeyframes : fromSnapshot}
            transition={spanTransition}
            onAnimationComplete={
              index === elements.length - 1 ? handleComplete : undefined
            }
            style={{
              display: "inline-block",
              willChange: inView && !completed ? "transform, opacity" : "auto",
            }}
          >
            {segment === " " ? "\u00A0" : segment}
            {animateBy === "words" && index < elements.length - 1 && "\u00A0"}
          </motion.span>
        );
      })}
    </p>
  );
};

export default BlurText;
