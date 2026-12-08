// The words typed into a character sheet tab's "Find" box, shared with every
// list under it. Anywhere without a box gets "" and shows everything.
import { createContext, useContext } from "react";

export const FindContext = createContext("");

// The search as typed, without stray spaces at either end.
export function useFindQuery() {
  return useContext(FindContext).trim();
}

// True when any of the texts contains the search (capitals don't matter).
// An empty search matches everything.
export function matchesFind(query, ...texts) {
  const wanted = query.toLowerCase();
  return !wanted || texts.some((text) => String(text ?? "").toLowerCase().includes(wanted));
}
