import { test, expect } from "@playwright/test";
import { initialJourneyState, journeyReducer } from "../src/lib/journey/journeyState.js";

// The one source of truth for the Journey: which chapter, where it is
// travelling, whether the card is open, whether the Journey is on screen.
test.describe.configure({ mode: "parallel" });

const run = (events, from = initialJourneyState) => events.reduce(journeyReducer, from);

test("starts at the first chapter, card closed, on screen", () => {
  expect(initialJourneyState).toEqual({ active: 0, target: null, cardOpen: false, inJourney: true });
});

test("scrolling moves the chapter only when nothing is travelling", () => {
  expect(run([{ type: "scrolled", index: 3 }]).active).toBe(3);
  const travelling = run([{ type: "request", index: 6 }, { type: "scrolled", index: 2 }]);
  expect(travelling).toMatchObject({ active: 6, target: 6 });
});

test("a request sets the chapter and the target, and opens the card when asked", () => {
  expect(run([{ type: "request", index: 5, openCard: true }])).toMatchObject({ active: 5, target: 5, cardOpen: true });
  expect(run([{ type: "request", index: 5 }]).cardOpen).toBe(false);
});

test("a request without openCard keeps an open card open (keys move through cards)", () => {
  expect(run([{ type: "request", index: 2, openCard: true }, { type: "arrived" }, { type: "request", index: 3 }]).cardOpen).toBe(true);
});

test("arriving or the visitor scrolling ends the travel", () => {
  expect(run([{ type: "request", index: 4 }, { type: "arrived" }]).target).toBeNull();
  const cancelled = run([{ type: "request", index: 7 }, { type: "userScroll" }, { type: "scrolled", index: 2 }]);
  expect(cancelled).toMatchObject({ active: 2, target: null });
});

test("scrolling the page to another chapter closes the card", () => {
  const state = run([{ type: "request", index: 5, openCard: true }, { type: "arrived" }, { type: "scrolled", index: 6 }]);
  expect(state).toMatchObject({ active: 6, cardOpen: false });
  const same = run([{ type: "request", index: 5, openCard: true }, { type: "arrived" }, { type: "scrolled", index: 5 }]);
  expect(same.cardOpen).toBe(true);
});

test("leaving the Journey closes the card; coming back keeps it closed", () => {
  const state = run([{ type: "request", index: 7, openCard: true }, { type: "left" }]);
  expect(state).toMatchObject({ cardOpen: false, inJourney: false, target: null });
  expect(run([{ type: "entered" }], state)).toMatchObject({ inJourney: true, cardOpen: false });
});

test("home goes to the first chapter with the card closed", () => {
  const state = run([{ type: "request", index: 5, openCard: true }, { type: "home" }]);
  expect(state).toMatchObject({ active: 0, target: 0, cardOpen: false });
});

test("close closes the card and nothing else", () => {
  const state = run([{ type: "request", index: 3, openCard: true }, { type: "arrived" }, { type: "close" }]);
  expect(state).toEqual({ active: 3, target: null, cardOpen: false, inJourney: true });
});
