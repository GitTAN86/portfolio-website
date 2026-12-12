// The Journey's one source of truth. Every input (scrolling, the rail, keys,
// globe pins, nav links, leaving the section) becomes an event here, so the
// highlighted chapter, the open card and the globe can never disagree.
//
//   active     the chapter the visitor is reading
//   target     where a rail/key/pin request is travelling to, or null
//   cardOpen   whether the detail card for `active` is open
//   inJourney  whether the Journey crosses the middle of the screen

export const initialJourneyState = { active: 0, target: null, cardOpen: false, inJourney: true };

export function journeyReducer(state, event) {
  switch (event.type) {
    case "scrolled": {
      // While travelling, passing chapters don't count.
      if (state.target !== null || event.index === state.active) return state;
      // The card belongs to one chapter: reading on to another closes it.
      return { ...state, active: event.index, cardOpen: false };
    }
    case "request":
      return {
        ...state,
        active: event.index,
        target: event.index,
        cardOpen: event.openCard === undefined ? state.cardOpen : Boolean(event.openCard),
      };
    case "arrived":
    case "userScroll":
      return state.target === null ? state : { ...state, target: null };
    case "close":
      return state.cardOpen ? { ...state, cardOpen: false } : state;
    case "left":
      return { ...state, inJourney: false, cardOpen: false, target: null };
    case "entered":
      return state.inJourney ? state : { ...state, inJourney: true };
    case "home":
      return { ...state, active: 0, target: 0, cardOpen: false };
    default:
      return state;
  }
}
