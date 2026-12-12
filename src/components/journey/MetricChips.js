"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { pickText } from "@/lib/journey/normalize";

// "80→95%", "−45%", "40+": the last number counts up from zero when the
// chips come into view. The finished value is the text in the page; only
// the visible copy animates, and not at all with reduced motion.
const lastNumber = /(\d+(?:\.\d+)?)(?!.*\d)/;

export default function MetricChips({ metrics, locale }) {
  const listRef = useRef(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const values = Array.from(list.querySelectorAll("[data-count]"));
    const tweens = [];
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      values.forEach((element, index) => {
        const full = element.dataset.count;
        const match = full.match(lastNumber);
        if (!match) return;
        const target = Number(match[1]);
        const counter = { value: 0 };
        tweens.push(
          gsap.to(counter, {
            value: target,
            duration: 1.4,
            delay: index * 0.12,
            ease: "power2.out",
            onUpdate: () => {
              element.textContent = full.replace(lastNumber, String(Math.round(counter.value)));
            },
            onComplete: () => {
              element.textContent = full;
            },
          })
        );
      });
    });
    observer.observe(list);
    return () => {
      observer.disconnect();
      tweens.forEach((tween) => tween.kill());
      values.forEach((element) => {
        element.textContent = element.dataset.count;
      });
    };
  }, [metrics]);

  const shown = metrics.filter((metric) => metric.value);
  if (shown.length === 0) return null;
  return (
    <ul ref={listRef} className="journey-metrics">
      {shown.map((metric, index) => (
        <li key={index} className="journey-metric">
          <span className="journey-metric__value">
            <span className="visually-hidden">{metric.value}</span>
            <span aria-hidden="true" data-count={metric.value}>
              {metric.value}
            </span>
          </span>
          <span className="journey-metric__label">{pickText(metric.label, locale)}</span>
        </li>
      ))}
    </ul>
  );
}
