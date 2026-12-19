import type { CSSProperties } from "react";

interface StarDustLayerProps {
  tone?: "cosmic" | "warm";
}

const SPECKS: Array<{
  left: string;
  top: string;
  size: string;
  dx: string;
  dy: string;
  dur: string;
  delay: string;
}> = [
  { left: "-6%", top: "24%", size: "2px", dx: "-6px", dy: "-4px", dur: "3.1s", delay: "0s" },
  { left: "10%", top: "82%", size: "1.5px", dx: "-4px", dy: "4px", dur: "3.5s", delay: "0.4s" },
  { left: "26%", top: "-8%", size: "1.5px", dx: "5px", dy: "-4px", dur: "2.9s", delay: "0.8s" },
  { left: "48%", top: "92%", size: "2px", dx: "4px", dy: "3px", dur: "3.3s", delay: "0.2s" },
  { left: "70%", top: "-4%", size: "1.5px", dx: "-5px", dy: "-3px", dur: "3.6s", delay: "1.0s" },
  { left: "88%", top: "78%", size: "2px", dx: "6px", dy: "-4px", dur: "2.8s", delay: "0.5s" },
  { left: "104%", top: "28%", size: "2.5px", dx: "7px", dy: "-2px", dur: "3.2s", delay: "0.7s" },
];

/**
 * Borderless stardust cloud, tapered comet-dust tail, and free-floating motes.
 */
export function StarDustLayer({ tone = "cosmic" }: StarDustLayerProps) {
  const isWarm = tone === "warm";
  const speckColor = isWarm ? "bg-amber-100" : "bg-indigo-100";
  const nebulaStyle: CSSProperties = {
    background: isWarm
      ? "radial-gradient(ellipse at center, rgba(251, 211, 141, 0.22) 0%, rgba(245, 158, 11, 0.06) 45%, transparent 72%)"
      : "radial-gradient(ellipse at center, rgba(129, 140, 248, 0.26) 0%, rgba(99, 102, 241, 0.08) 45%, transparent 72%)",
  };
  const tailGradient = isWarm
    ? "linear-gradient(90deg, transparent 0%, rgba(245, 194, 138, 0.22) 38%, rgba(255, 244, 224, 0.92) 92%, #ffffff 100%)"
    : "linear-gradient(90deg, transparent 0%, rgba(129, 140, 248, 0.28) 38%, rgba(224, 231, 255, 0.95) 92%, #ffffff 100%)";

  return (
    <>
      {/* Diffused borderless nebula cloud behind the text */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-6 -inset-y-2 rounded-full blur-md opacity-75 group-hover:opacity-100 group-hover:scale-110 transition-[opacity,transform] duration-500 motion-reduce:transition-none transform-gpu"
        style={nebulaStyle}
      />

      {/* Tapered comet-dust trail & glowing star nucleus beneath the label */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-2 right-2 bottom-0.5 h-[1.5px] opacity-80 group-hover:opacity-100 group-hover:scale-x-105 transition-[opacity,transform] duration-500 motion-reduce:transition-none transform-gpu origin-right"
        style={{ background: tailGradient }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2 bottom-[2.75px] w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_10px_2px_rgba(255,244,224,0.9)] translate-x-1/2 translate-y-1/2 group-hover:scale-125 transition-transform duration-500 motion-reduce:transition-none transform-gpu"
      />

      {/* Free-floating stardust motes (unclipped, no bounding box) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 motion-reduce:hidden"
      >
        {SPECKS.map((s, idx) => (
          <span
            key={idx}
            className={`stardust-speck absolute rounded-full ${speckColor} shadow-[0_0_6px_currentColor]`}
            style={
              {
                left: s.left,
                top: s.top,
                width: s.size,
                height: s.size,
                "--dx": s.dx,
                "--dy": s.dy,
                "--dur": s.dur,
                "--delay": s.delay,
              } as CSSProperties
            }
          />
        ))}
      </span>
    </>
  );
}
