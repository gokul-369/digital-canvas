import { useEffect, useRef } from "react";
import type { ThemeClassSet } from "../../types";
import { hero } from "../../data";
import Fade from "../../animations/Fade";
import Button from "../Button";
import BlurText from "../../animations/Text/BlurText";
import { HashLink } from "react-router-hash-link";
import { scrollWithLenis } from "../../utils/scroll";

import { IoChevronDownOutline } from "react-icons/io5";
import { useNavigate } from "react-router";
import { useAppContext } from "../../context/AppContext";
import { LuMail } from "react-icons/lu";
import { HiOutlineBriefcase } from "react-icons/hi2";

import LiquidEther from "../Backgrounds/LiquidEther";
import DistantGargantua from "../Reveal/DistantGargantua";
import { isMobile } from "../../utils/styleFactory";
import useTheme from "../../hooks/useTheme";
import { clampDelta, damp, prefersReducedMotion } from "../../utils/threePerf";

type HeroProps = {
  theme: ThemeClassSet;
  colors: string[];
};

function Hero({ theme, colors }: HeroProps) {
  const navigate = useNavigate();
  const { openCollaborate, openGargantua, isGargantuaOpen } = useAppContext();
  const { theme: currentTheme } = useTheme();
  const isDark = currentTheme === "dark";
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const parallaxBgRef = useRef<HTMLDivElement | null>(null);
  const parallaxContentRef = useRef<HTMLDivElement | null>(null);

  // Smooth 100Hz+ delta-time pointer & scroll parallax on Hero without React re-renders
  useEffect(() => {
    if (prefersReducedMotion()) return;

    let targetX = 0;
    let targetY = 0;
    let smoothX = 0;
    let smoothY = 0;
    let targetScroll = 0;
    let smoothScroll = 0;
    let isVisible = true;
    let lastTime = performance.now();
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      targetX = (e.clientX / window.innerWidth) * 2 - 1;
      targetY = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    const onScroll = () => {
      const vh = window.innerHeight || 900;
      targetScroll = Math.max(0, Math.min(1, window.scrollY / vh));
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.01 }
    );
    if (heroSectionRef.current) observer.observe(heroSectionRef.current);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    window.addEventListener("scroll", onScroll, { passive: true });

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible) return;

      const dt = clampDelta((now - lastTime) * 0.001);
      lastTime = now;

      smoothX = damp(smoothX, targetX, 6.0, dt);
      smoothY = damp(smoothY, targetY, 6.0, dt);
      smoothScroll = damp(smoothScroll, targetScroll, 7.0, dt);

      if (parallaxBgRef.current) {
        const bgX = -smoothX * 12;
        const bgY = -smoothY * 10 + smoothScroll * 60;
        const bgScale = 1.03 + smoothScroll * 0.04;
        parallaxBgRef.current.style.transform = `translate3d(${bgX}px, ${bgY}px, 0) scale(${bgScale})`;
      }

      if (parallaxContentRef.current) {
        const fgX = smoothX * 8;
        const fgY = smoothY * 6 - smoothScroll * 36;
        parallaxContentRef.current.style.transform = `translate3d(${fgX}px, ${fgY}px, 0)`;
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <section ref={heroSectionRef} className="min-h-dvh relative w-full bg-transparent overflow-hidden [perspective:900px]">
      {/* LiquidEther with smooth feathered bottom dissolve & pointer/scroll parallax */}
      <div
        ref={parallaxBgRef}
        className={`absolute inset-0 h-full w-full pointer-events-none -z-0 transition-[opacity,transform] duration-700 ease-in will-change-transform transform-gpu ${
          isGargantuaOpen ? "opacity-0 scale-125" : "opacity-40 dark:opacity-100 scale-100"
        }`}
        style={{
          maskImage:
            "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 60%, rgba(0,0,0,0) 98%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 60%, rgba(0,0,0,0) 98%)",
        }}
      >
        <LiquidEther
          colors={colors}
          mouseForce={isMobile ? (isDark ? 7 : 4) : (isDark ? 11 : 6)}
          isViscous
          iterationsViscous={isMobile ? 6 : 8}
          iterationsPoisson={isMobile ? 8 : 12}
          resolution={0.2}
          autoIntensity={isDark ? (isMobile ? 1.2 : 1.6) : (isMobile ? 0.5 : 0.7)}
          autoResumeDelay={1500}
          autoRampDuration={0.3}
          isBounce
        />
      </div>

      <DistantGargantua onClick={openGargantua} />

      <div
        ref={parallaxContentRef}
        className="relative min-h-dvh w-full flex flex-col items-center justify-between pt-16 pb-20 md:pb-10 pointer-events-none will-change-transform transform-gpu [transform-style:preserve-3d]"
      >
        <div aria-hidden="true" className="flex-1" />
        {/* main hero content physically passes behind/around camera in 3D as camera flies toward Gargantua */}
        <div
          className={`content flex flex-col gap-4 sm:gap-6 px-5 sm:px-8 lg:px-44 transition-[opacity,transform] duration-500 ease-in motion-reduce:transition-none will-change-transform transform-gpu ${
            isGargantuaOpen
              ? "opacity-0 [transform:translate3d(-48px,28px,360px)] pointer-events-none"
              : "opacity-100 [transform:translate3d(0,0,0)] pointer-events-auto"
          }`}
        >
          <BlurText
            className="text-center"
            animateBy="tags"
            delay={200}
            direction="top"
          >
            <div
              className={`lg:text-lg text-xs tracking-widest uppercase font-normal ${theme.textPrimary}`}
              dangerouslySetInnerHTML={{ __html: hero.title }}
            />
          </BlurText>
          <Fade variant="fade-up" delay={300} className={"mt-2 text-center"}>
            <h1
              className={`${theme.headerGradient} bg-clip-text text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-sacramento font-normal tracking-normal text-transparent leading-[1.45] md:leading-[1.6] py-4 sm:py-6 px-2 sm:px-4 -my-3 sm:-my-4 inline-block overflow-visible`}
            >
              {hero.punchLine}
            </h1>

            <p className={`mt-4 lg:text-lg text-xs font-bold tracking-tight ${theme.textSecondary}`}>
              {hero.shortDescription}
            </p>
          </Fade>
          <Fade variant="fade-up" delay={500} className={"text-center"}>
            <div
              className={`${theme.textSecondary} max-w-2xl lg:text-base text-xs mx-auto leading-relaxed`}
              dangerouslySetInnerHTML={{ __html: hero.longDescription }}
            />
            <div className="inline-flex flex-wrap gap-3 sm:gap-5 items-center justify-center mt-8 sm:mt-10">
              <Button
                text="Get in touch"
                variant="primary"
                icon={<LuMail className="ml-1" />}
                onClick={openCollaborate}
              />
              <Button
                text="View Work"
                icon={<HiOutlineBriefcase className="ml-1" />}
                variant="tertiary"
                onClick={() => {
                  navigate("/experience");
                }}
              />
            </div>
          </Fade>
        </div>

        <div className="flex-1 flex items-end justify-center pt-6">
          <HashLink
            to={"/#about"}
            scroll={scrollWithLenis}
            aria-label="Scroll to about section"
            className="pointer-events-auto z-20 p-2"
          >
            <IoChevronDownOutline
              className={`animate-bounce ${theme.textPrimary}`}
            />
          </HashLink>
        </div>
      </div>
    </section>
  );
}

export default Hero;
