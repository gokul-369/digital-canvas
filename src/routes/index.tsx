import { Route, Routes, useLocation } from "react-router";
import { scrollToTop } from "../utils/scroll";
import Home from "../pages/Home";

import Nav from "../components/Nav";
import ReactLenis, { useLenis } from "lenis/react";
import { Loader } from "../components/Loader";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";

import { lazy, Suspense, useEffect, useState } from "react";
import CollaboratePanel from "../components/Collaborate";
import PortfolioAI from "../components/PortfolioAI";
import GargantuaReveal from "../components/Reveal/GargantuaReveal";
import { useAppContext } from "../context/AppContext";
import Footer from "../components/Footer";
import CustomCursor from "../components/Cursor";

import { manifest } from "./manifest";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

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

export function AppRoutes() {
  const { isCollaborateOpen, closeCollaborate } = useAppContext();
  const [showApp, setShowApp] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);

  return (
    <ReactLenis
      root
      options={{
        duration: 1.15,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: 0.92,
        touchMultiplier: 1.5,
      }}
    >
      {!hasEntered && (
        <GargantuaReveal
          onStartEnter={() => setShowApp(true)}
          onComplete={() => setHasEntered(true)}
        />
      )}
      {showApp && (
        <>
          <CustomCursor />
          <ScrollSync />
          <CollaboratePanel isOpen={isCollaborateOpen} onClose={closeCollaborate} />
          <Analytics />
          <SpeedInsights />
          <Nav />
          <Routes>
            <Route path={manifest.home} element={<Home />} />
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
          <PortfolioAI />
        </>
      )}
    </ReactLenis>
  );
}
