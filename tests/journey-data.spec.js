import { test, expect } from "@playwright/test";
import { DEFAULT_JOURNEY } from "../src/lib/journey/defaults.js";
import { pickText, normalizeJourney, visibleStops } from "../src/lib/journey/normalize.js";
import { latLngToVector, arcPoints } from "../src/lib/journey/geo.js";

// Pure data and maths behind the Journey; no browser needed.
test.describe.configure({ mode: "parallel" });

const STOP_IDS = ["intro", "chalus", "move", "msc", "singtel", "sap", "ai", "europe"];
const close = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;

test("pickText falls back to English", () => {
  expect(pickText({ en: "Hi", fa: "" }, "fa")).toBe("Hi");
  expect(pickText({ en: "Hi", fa: "سلام" }, "fa")).toBe("سلام");
  expect(pickText("Plain", "de")).toBe("Plain");
  expect(pickText(null, "en")).toBe("");
});

test("default story has the 8 stops in order", () => {
  expect(DEFAULT_JOURNEY.stops.map((stop) => stop.id)).toEqual(STOP_IDS);
  const sap = DEFAULT_JOURNEY.stops.find((stop) => stop.id === "sap");
  expect(sap.badges.map((badge) => badge.year)).toEqual(["2017", "2018", "2024"]);
  expect(sap.badges.map((badge) => badge.name)).toEqual(["SellbyTel", "Webhelp", "Concentrix"]);
  for (const stop of DEFAULT_JOURNEY.stops) expect(pickText(stop.title, "en")).not.toBe("");
});

test("normalizeJourney survives junk and merges by id", () => {
  expect(visibleStops(normalizeJourney(null)).map((s) => s.id)).toEqual(STOP_IDS);
  expect(visibleStops(normalizeJourney("nonsense")).length).toBe(8);

  const bad = normalizeJourney({ stops: [{ id: "chalus", lat: "x" }] });
  expect(bad.stops.find((s) => s.id === "chalus").lat).toBe(36.655);

  const added = normalizeJourney({ stops: [{ id: "new", lat: 1, lng: 2, title: { en: "T" } }] });
  expect(added.stops.at(-1).id).toBe("new");
  expect(added.stops.at(-1).lat).toBe(1);

  const noCoords = normalizeJourney({ stops: [{ id: "x2", title: { en: "No place" } }] });
  expect(noCoords.stops.at(-1).lat).toBeNull();

  const hidden = normalizeJourney({ stops: [{ id: "msc", visible: false }] });
  expect(visibleStops(hidden).map((s) => s.id)).not.toContain("msc");
  expect(hidden.stops.map((s) => s.id)).toContain("msc");
});

test("normalizeJourney keeps CMS order and edits", () => {
  const edited = normalizeJourney({
    stops: [
      { id: "sap", title: { en: "Edited" } },
      { id: "chalus" },
    ],
  });
  expect(edited.stops.slice(0, 2).map((s) => s.id)).toEqual(["sap", "chalus"]);
  expect(pickText(edited.stops[0].title, "en")).toBe("Edited");
  // Fields the CMS left out come from the defaults.
  expect(edited.stops[0].badges.length).toBe(3);
});

test("fills every language", () => {
  const languages = [{ code: "en" }, { code: "fa" }, { code: "de" }];
  const journey = normalizeJourney(undefined, DEFAULT_JOURNEY, languages);
  for (const stop of journey.stops) {
    expect(Object.keys(stop.title).sort()).toEqual(["de", "en", "fa"]);
  }
});

test("latLngToVector puts places on the sphere", () => {
  const front = latLngToVector(0, 0, 1);
  expect(close(front.x, 0) && close(front.y, 0) && close(front.z, 1)).toBe(true);
  expect(close(latLngToVector(90, 0, 2).y, 2)).toBe(true);
  const east = latLngToVector(0, 90, 1);
  expect(close(east.x, 1)).toBe(true);
});

test("arcPoints runs from A to B above the surface", () => {
  const a = { lat: 36.655, lng: 51.42 };
  const b = { lat: 3.139, lng: 101.687 };
  const points = arcPoints(a, b, 1);
  expect(points.length).toBe(65);
  const start = latLngToVector(a.lat, a.lng, 1);
  const end = latLngToVector(b.lat, b.lng, 1);
  expect(close(points[0].x, start.x, 1e-6) && close(points[0].z, start.z, 1e-6)).toBe(true);
  expect(close(points[64].y, end.y, 1e-6)).toBe(true);
  const mid = points[32];
  expect(Math.hypot(mid.x, mid.y, mid.z)).toBeGreaterThan(1);
});

test("normalizeJourney reads the admin's JSON string", () => {
  const stored = JSON.stringify({ enabled: false, stops: [{ id: "sap", title: { en: "From JSON" } }] });
  const journey = normalizeJourney(stored);
  expect(journey.enabled).toBe(false);
  expect(pickText(journey.stops[0].title, "en")).toBe("From JSON");
});

test("CMS links keep only http(s) addresses", () => {
  const journey = normalizeJourney({
    passes: [
      { label: { en: "Bad" }, fileUrl: "javascript:alert(1)" },
      { label: { en: "Data" }, fileUrl: "data:text/html,hi" },
      { label: { en: "Good" }, fileUrl: "https://example.com/cv.pdf" },
    ],
    projects: { items: [{ name: "X", url: "  JaVaScript:alert(1)" }, { name: "Y", url: "https://example.com" }] },
  });
  expect(journey.passes.map((pass) => pass.fileUrl)).toEqual(["", "", "https://example.com/cv.pdf"]);
  expect(journey.projects.items.map((project) => project.url)).toEqual(["", "https://example.com"]);
});
