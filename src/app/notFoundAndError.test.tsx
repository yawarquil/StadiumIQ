import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import NotFound from "./not-found";
import ErrorBoundary from "./error";

describe("localized 404 page", () => {
  it("renders the localized title, body and a route home", () => {
    render(
      <LocaleProvider>
        <NotFound />
      </LocaleProvider>,
    );
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
  });
});

describe("app error boundary", () => {
  it("renders a localized recovery screen and retries via reset()", async () => {
    const reset = vi.fn();
    render(
      <LocaleProvider>
        <ErrorBoundary reset={reset} />
      </LocaleProvider>,
    );
    expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
