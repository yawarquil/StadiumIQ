import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Testing Library auto-cleanup only registers itself when test globals are
// enabled; this project keeps globals off, so clean up explicitly.
afterEach(() => {
  cleanup();
});
