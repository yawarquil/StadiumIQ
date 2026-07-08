import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { LandingContent } from "./LandingContent";

/** The landing must present all three role surfaces — fan, ops, volunteer. */
describe("LandingContent", () => {
  it("renders one entry card per role surface with the right destinations", () => {
    render(
      <LocaleProvider>
        <LandingContent />
      </LocaleProvider>,
    );

    expect(screen.getByRole("link", { name: /Open Fan Companion/ })).toHaveAttribute(
      "href",
      "/assistant",
    );
    expect(screen.getByRole("link", { name: /Open Ops Command Center/ })).toHaveAttribute(
      "href",
      "/ops",
    );
    expect(screen.getByRole("link", { name: /Open Volunteer Hub/ })).toHaveAttribute(
      "href",
      "/volunteer",
    );
  });

  it("labels the telemetry as simulated", () => {
    render(
      <LocaleProvider>
        <LandingContent />
      </LocaleProvider>,
    );
    expect(screen.getAllByText(/Simulated telemetry · seed 2026/).length).toBeGreaterThan(0);
  });
});
