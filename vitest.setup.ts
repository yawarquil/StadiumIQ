import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Node 20 gives jsdom's window a Web Storage implementation out of the box.
// Node 21+ ships its own experimental `localStorage` global that is `undefined`
// unless `--localstorage-file` is passed, and it shadows jsdom's — so
// `window.localStorage` reads back undefined and component tests that touch
// storage throw. Provide a spec-compliant in-memory Storage when the runtime
// leaves one missing, so the suite behaves identically on Node 20 and 22+.
function installMemoryStorage(): void {
  // Node-environment test files have no `window`; storage is jsdom-only.
  if (typeof window === "undefined") return;

  class MemoryStorage implements Storage {
    private store = new Map<string, string>();
    get length(): number {
      return this.store.size;
    }
    clear(): void {
      this.store.clear();
    }
    getItem(key: string): string | null {
      return this.store.get(key) ?? null;
    }
    key(index: number): string | null {
      return [...this.store.keys()][index] ?? null;
    }
    removeItem(key: string): void {
      this.store.delete(key);
    }
    setItem(key: string, value: string): void {
      this.store.set(key, value);
    }
  }

  // DOM types declare `window.localStorage` as a non-null `Storage`, but under
  // Node's experimental global it reads back `undefined` at runtime — so probe
  // it through `unknown` to make the guard legitimate rather than dead code.
  const win = window as unknown as Record<string, { clear?: unknown } | undefined>;
  for (const name of ["localStorage", "sessionStorage"] as const) {
    let usable = false;
    try {
      const slot = win[name];
      usable = slot != null && typeof slot.clear === "function";
    } catch {
      usable = false;
    }
    if (!usable) {
      Object.defineProperty(window, name, {
        configurable: true,
        value: new MemoryStorage(),
      });
    }
  }
}

installMemoryStorage();

// Testing Library auto-cleanup only registers itself when test globals are
// enabled; this project keeps globals off, so clean up explicitly.
afterEach(() => {
  cleanup();
});
