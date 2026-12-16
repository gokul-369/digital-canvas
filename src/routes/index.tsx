import { lazy, Suspense, useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router";
import { scrollToTop } from "../utils/scroll";

import Nav from "../components/Nav";
import ReactLenis, { useLenis } from "lenis/react";
import { Loader } from "../components/Loader";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";

import { useAppContext } from "../context/AppContext";
import Footer from "../components/Footer";
import CustomCursor from "../components/Cursor";

import { manifest } from "./manifest";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReducedMotion } from "../utils/threePerf";

gsap.registerPlugin(ScrollTrigger);

const Home = lazy(() => import("../pages/Home"));
const CollaboratePanel = lazy(() => import("../components/Collaborate"));
const PortfolioAI = lazy(() => import("../components/PortfolioAI"));
const GargantuaReveal = lazy(() => import("../components/Reveal/GargantuaReveal"));

const Experience = lazy(() => import("../pages/Experience"));
const SkillsPage = lazy(() => import("../pages/SkillsPage"));
const ProjectsPage = lazy(() => import("../pages/ProjectsPage"));
const ImageGallery = lazy(() => import("../pages/ImageGallery"));
const BooksPage = lazy(() => import("../pages/BooksPage"));

function ScrollSync() {
  const { pathname, hash } = useLocation();
  const lenis = useLenis(() => {
    ScrollTrigger.update();
  });

  useEffect(() => {
    if (lenis) {
      (window as unknown as { __lenis?: typeof lenis }).__lenis = lenis;
    }
    ScrollTrigger.refresh();
  }, [lenis]);

  useEffect(() => {
    if (!hash || hash === "#home") {
      scrollToTop(true);
    }
  }, [pathname, hash]);

  return null;
}

const GARGANTUA_SEEN_KEY = "gokul_gargantua_seen_v1";

function readGargantuaSeen(): boolean {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(GARGANTUA_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markGargantuaSeen(): void {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(GARGANTUA_SEEN_KEY, "1");
    }
  } catch {
    // Ignore storage errors in restricted browser contexts
  }
}

export function AppRoutes() {
  const { isCollaborateOpen, closeCollaborate, isGargantuaOpen, closeGargantua } = useAppContext();
  const [initialSeen] = useState(readGargantuaSeen);
  const [showApp, setShowApp] = useState(initialSeen);
  const [hasEntered, setHasEntered] = useState(initialSeen);
  const [hasOpenedCollaborate, setHasOpenedCollaborate] = useState(isCollaborateOpen);
  const reducedMotion = prefersReducedMotion();

  if (isCollaborateOpen && !hasOpenedCollaborate) {
    setHasOpenedCollaborate(true);
  }

  useEffect(() => {
    if (!initialSeen) {
      markGargantuaSeen();
    }
  }, [initialSeen]);

  return (
    <ReactLenis
      root
      options={{
        duration: reducedMotion ? 0 : 1.15,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: !reducedMotion,
        wheelMultiplier: 0.92,
        touchMultiplier: 1.5,
      }}
    >
      {!hasEntered && (
        <Suspense fallback={null}>
          <GargantuaReveal
            mode="intro"
            onStartEnter={() => setShowApp(true)}
            onComplete={() => {
              markGargantuaSeen();
              setHasEntered(true);
            }}
          />
        </Suspense>
      )}
      {hasEntered && isGargantuaOpen && (
        <Suspense fallback={null}>
          <GargantuaReveal
            mode="explore"
            onComplete={closeGargantua}
          />
        </Suspense>
      )}
      {showApp && (
        <>
          <CustomCursor />
          <ScrollSync />
          {hasOpenedCollaborate && (
            <Suspense fallback={null}>
              <CollaboratePanel isOpen={isCollaborateOpen} onClose={closeCollaborate} />
            </Suspense>
          )}
          <Analytics />
          <SpeedInsights />
          <Nav />
          <Routes>
            <Route
              path={manifest.home}
              element={
                <Suspense fallback={<Loader />}>
                  <Home />
                </Suspense>
              }
            />
            <Route
              path={manifest.experience}
              element={
                <Suspense fallback={<Loader />}>
                  <Experience />
                </Suspense>
              }
            />
            <Route
              path={manifest.skills}
              element={
                <Suspense fallback={<Loader />}>
                  <SkillsPage />
                </Suspense>
              }
            />
            <Route
              path={manifest.projects}
              element={
                <Suspense fallback={<Loader />}>
                  <ProjectsPage />
                </Suspense>
              }
            />
            <Route
              path={manifest.gallery}
              element={
                <Suspense fallback={<Loader />}>
                  <ImageGallery />
                </Suspense>
              }
            />
            <Route
              path={manifest.books}
              element={
                <Suspense fallback={<Loader />}>
                  <BooksPage />
                </Suspense>
              }
            />
          </Routes>

          <Footer />
          <Suspense fallback={null}>
            <PortfolioAI />
          </Suspense>
        </>
      )}
    </ReactLenis>
  );
}
