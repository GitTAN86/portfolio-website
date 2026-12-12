"use client";

import { useEffect, useRef } from "react";
import { GREETINGS } from "@/lib/journey/greetings";

/**
 * Mounts the three.js globe once the page has painted. three.js is loaded
 * with import(), so the name and chapters never wait for it. The render
 * loop stops while the globe is off screen or the tab is hidden.
 */
export default function GlobeCanvas({ stops, activeIndex, cardOpen, onPinClick, onFail, onReady, onShow, onRunningChange }) {
  const canvasRef = useRef(null);
  const globeRef = useRef(null);
  const latest = useRef({ stops, activeIndex, cardOpen, onPinClick, onFail, onReady, onShow, onRunningChange });
  useEffect(() => {
    latest.current = { stops, activeIndex, cardOpen, onPinClick, onFail, onReady, onShow, onRunningChange };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let onScreen = true;
    let observer;
    let resizeObserver;

    const syncRunning = () => {
      const globe = globeRef.current;
      if (!globe) return;
      const running = onScreen && document.visibilityState === "visible";
      if (running) globe.resume();
      else globe.pause();
      latest.current.onRunningChange?.(running);
    };

    const start = async () => {
      try {
        const { createGlobe } = await import("./globe/createGlobe");
        if (cancelled) return;
        const { stops: initialStops, activeIndex: initialIndex } = latest.current;
        const globe = createGlobe(canvas, {
          stops: initialStops,
          greetings: GREETINGS,
          onPinClick: (index) => latest.current.onPinClick?.(index),
          onContextLost: () => latest.current.onFail?.(),
        });
        globeRef.current = globe;
        globe.flyTo(initialIndex, { instant: true });
        globe.setLayout({ cardOpen: latest.current.cardOpen });
        latest.current.onShow?.(initialStops[initialIndex]?.id);
        latest.current.onReady?.();
        syncRunning();
      } catch (error) {
        console.warn("Globe unavailable, using the Lite journey:", error);
        if (!cancelled) latest.current.onFail?.();
      }
    };

    // Wait for the first paint before pulling in three.js.
    const firstPaint = requestAnimationFrame(() => setTimeout(start, 0));

    observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      syncRunning();
    });
    observer.observe(canvas);
    resizeObserver = new ResizeObserver(() => globeRef.current?.resize());
    resizeObserver.observe(canvas);
    document.addEventListener("visibilitychange", syncRunning);
    // Switching to or from a right-to-left language mirrors the page: the
    // globe moves to the other side at once.
    const directionObserver = new MutationObserver(() => globeRef.current?.setLayout({}));
    directionObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["dir"] });

    return () => {
      cancelled = true;
      cancelAnimationFrame(firstPaint);
      observer.disconnect();
      resizeObserver.disconnect();
      directionObserver.disconnect();
      document.removeEventListener("visibilitychange", syncRunning);
      globeRef.current?.dispose();
      globeRef.current = null;
    };
  }, []);

  useEffect(() => {
    globeRef.current?.setStops(stops);
  }, [stops]);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    globe.flyTo(activeIndex);
    latest.current.onShow?.(stops[activeIndex]?.id);
  }, [activeIndex, stops]);

  useEffect(() => {
    globeRef.current?.setLayout({ cardOpen });
  }, [cardOpen]);

  return <canvas ref={canvasRef} className="journey-globe" aria-hidden="true" />;
}
