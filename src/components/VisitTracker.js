"use client";

import { useEffect } from "react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

// Counts one visit per browser session, with anonymous details only: no IP
// address or location lookup, so no third-party request and no personal data.
export default function VisitTracker() {
  useEffect(() => {
    const trackVisit = async () => {
      if (!db) return;
      try {
        // One record per browser session (also avoids dev hot-reload duplicates)
        if (sessionStorage.getItem("visitTracked")) return;
        await addDoc(collection(db, "visits"), {
          userAgent: navigator.userAgent,
          screenWidth: window.innerWidth,
          language: navigator.language,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Unknown",
          timestamp: serverTimestamp(),
        });
        sessionStorage.setItem("visitTracked", "true");
      } catch (err) {
        console.error("Visit tracking error:", err);
      }
    };
    trackVisit();
  }, []);

  return null;
}
