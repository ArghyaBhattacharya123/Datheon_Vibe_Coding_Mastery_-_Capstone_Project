"use client";

import { useSyncExternalStore } from "react";

const SEARCH_EVENT = "brewpath-coffee-search";
const SEARCH_COMMIT_EVENT = "brewpath-coffee-search-commit";

let currentQuery = "";

export function getCoffeeSearchQuery(): string {
  return currentQuery;
}

export function setCoffeeSearchQuery(nextQuery: string, emitCommit = true): void {
  if (currentQuery === nextQuery) return;
  currentQuery = nextQuery;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SEARCH_EVENT));
    if (emitCommit) {
      window.dispatchEvent(
        new CustomEvent<string>(SEARCH_COMMIT_EVENT, { detail: nextQuery }),
      );
    }
  }
}

function subscribeSearch(callback: () => void) {
  window.addEventListener(SEARCH_EVENT, callback);
  return () => window.removeEventListener(SEARCH_EVENT, callback);
}

export function useCoffeeSearchQuery(): string {
  return useSyncExternalStore(
    subscribeSearch,
    getCoffeeSearchQuery,
    () => "",
  );
}

export function subscribeCoffeeSearchCommit(
  listener: (query: string) => void,
): () => void {
  if (typeof window === "undefined") return () => {};
  function handleCommit(event: Event) {
    const custom = event as CustomEvent<string>;
    listener(custom.detail ?? "");
  }
  window.addEventListener(SEARCH_COMMIT_EVENT, handleCommit);
  return () => window.removeEventListener(SEARCH_COMMIT_EVENT, handleCommit);
}
