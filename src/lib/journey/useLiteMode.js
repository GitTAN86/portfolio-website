"use client";

import { useCallback, useSyncExternalStore } from "react";

// Lite mode shows the journey as a plain timeline without WebGL. It is
// chosen for visitors who ask for less motion, devices without WebGL or
// with little memory or few cores, after a lost WebGL context, or by hand
// (header toggle, remembered in localStorage).

const STORAGE_KEY = "journey-lite";
const CHANGE_EVENT = "journey-lite-change";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

let webglSupport;
let contextLost = false;

const hasWebGL = () => {
  if (webglSupport === undefined) {
    try {
      const canvas = document.createElement("canvas");
      webglSupport = Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
    } catch {
      webglSupport = false;
    }
  }
  return webglSupport;
};

const isLowPower = () => {
  const memory = navigator.deviceMemory;
  const cores = navigator.hardwareConcurrency;
  return (typeof memory === "number" && memory <= 2) || (typeof cores === "number" && cores <= 2);
};

const readStored = () => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

const getSnapshot = () => {
  if (contextLost) return true;
  const stored = readStored();
  if (stored === "1") return true;
  if (stored === "0") return false;
  return window.matchMedia(REDUCED_MOTION).matches || isLowPower() || !hasWebGL();
};

// The static HTML is the full journey; Lite takes over after hydration.
const getServerSnapshot = () => false;

const subscribe = (onChange) => {
  const media = window.matchMedia(REDUCED_MOTION);
  media.addEventListener("change", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    media.removeEventListener("change", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
};

// The globe calls this when the browser drops its WebGL context.
export const reportContextLost = () => {
  contextLost = true;
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

export function useLiteMode() {
  const lite = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const setLite = useCallback((value) => {
    try {
      localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
    } catch {
      // Private mode: the choice lasts for this page view only.
    }
    if (!value) contextLost = false;
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);
  return { lite, setLite };
}
