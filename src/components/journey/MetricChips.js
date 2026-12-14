"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { pickText } from "@/lib/journey/normalize";

// "80→95%", "−45%", "40+": the last number counts up when the chips come
// into view. A "from→to" figure counts from its first number (80→95 shows
// 80→80 … 80→95, never 80→8); any other counts from zero. The finished value
// is the text in the page; only the visible copy animates, each value keeps
// the width of its final text (digits are tabular), and with reduced motion
// nothing moves.
const NUMBER = /\d+(?:\.\d+)?/g;

export function countPlan(text) {
  const numbers = [...text.matchAll(NUMBER)];
  if (numbers.length === 0) return null;
  const last = numbers[numbers.length - 1];
  const target = Number(last[0]);
  const previous = numbers.length > 1 ? Number(numbers[numbers.length - 2][0]) : null;
  const from = previous !== null && previous <= target && /→|->|–|-/.test(text.slice(numbers[numbers.length - 2].index, last.index)) ? previous : 0;
  const decimals = (last[0].split(".")[1] || "").length;
  return {
    from,
    target,
    render: (value) => text.slice(0, last.index) + value.toFixed(decimals) + text.slice(last.index + last[0].length),
  };
}

export default function MetricChips({ metrics, locale }) {
  const listRef = useRef(null);
  const shown = metrics.filter((metric) => metric.value);
  const valuesKey = shown.map((metric) => metric.value).join("|");

  useEffect(() => {
    const list = listRef.current;
    if (!list || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const values = Array.from(list.querySelectorAll("[data-count]"));
    const tweens = [];
    const start = () =>
      values.forEach((element, index) => {
        const plan = countPlan(element.dataset.count);
        if (!plan) return;
        // Fixed to the final text's width (measured now, in the loaded
        // font), so the tile never resizes while counting.
        element.textContent = element.dataset.count;
        // Layout width, not the on-screen box: the card may still be scaling
        // in, which would make the box look narrower than the text is.
        element.style.minWidth = getComputedStyle(element).width;
        const counter = { value: plan.from };
        element.textContent = plan.render(plan.from);
        tweens.push(
          gsap.to(counter, {
            value: plan.target,
            duration: 1.4,
            delay: index * 0.12,
            ease: "power2.out",
            onUpdate: () => {
              element.textContent = plan.render(Math.round(counter.value));
            },
            onComplete: () => {
              element.textContent = element.dataset.count;
            },
          })
        );
      });
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      start();
    });
    observer.observe(list);
    return () => {
      observer.disconnect();
      tweens.forEach((tween) => tween.kill());
      values.forEach((element) => {
        element.textContent = element.dataset.count;
      });
    };
  }, [valuesKey]);

  if (shown.length === 0) return null;
  return (
    <ul ref={listRef} className="journey-metrics">
      {shown.map((metric, index) => (
        <li key={index} className="journey-metric">
          {/* Figures always read left to right, also on a Persian page. */}
          <span className="journey-metric__value" dir="ltr">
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
