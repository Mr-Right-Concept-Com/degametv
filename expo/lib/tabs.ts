import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import { palette } from "./theme";

// The app's main sections, defined once: the phone tab bar and Quick view's bar both map over this list.
export interface AppTab {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
}

export const tabs: AppTab[] = [
  { name: "index", title: "What's on", sf: { default: "film", selected: "film.fill" }, md: "movie", web: "movie" },
  { name: "passes", title: "Passes", sf: { default: "ticket", selected: "ticket.fill" }, md: "confirmation_number", web: "confirmation_number" },
  { name: "account", title: "Account", sf: { default: "person", selected: "person.fill" }, md: "person", web: "person" },
];

export const accent = palette.dark.primary;
// Android's selected-tab pill: the accent at low strength on the dark ground.
export const accentTint = "#4a1414";
