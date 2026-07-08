import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { useTelemetryStore, type CrowdAlert } from "@/components/telemetry/store";
import { ANNOUNCE_INTERVAL_MS, LiveAnnouncer } from "./LiveAnnouncer";

function alertFor(zoneId: string, minute: number, pct: number): CrowdAlert {
  return {
    id: `${zoneId}-${minute}`,
    zoneId,
    startedMinute: minute,
    latestPct: pct,
    trend: "up",
    mitigation: null,
    acknowledged: false,
    resolved: false,
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
  useTelemetryStore.setState({
    snapshot: null,
    connection: "live",
    alerts: [],
    selectedZoneId: null,
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("LiveAnnouncer", () => {
  it("announces a new alert politely via role=status", () => {
    render(
      <LocaleProvider>
        <LiveAnnouncer />
      </LocaleProvider>,
    );

    act(() => {
      useTelemetryStore.setState({ alerts: [alertFor("gate-c", 256, 92)] });
    });

    const region = screen.getByRole("status");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region.textContent).toContain("Gate C at 92% capacity");
  });

  it("throttles announcements to at most one per 30 seconds", () => {
    render(
      <LocaleProvider>
        <LiveAnnouncer />
      </LocaleProvider>,
    );

    act(() => {
      useTelemetryStore.setState({ alerts: [alertFor("gate-c", 256, 92)] });
    });
    const region = screen.getByRole("status");
    expect(region.textContent).toContain("Gate C");

    // A second alert arrives 5 (simulated) seconds later — held back.
    act(() => {
      vi.advanceTimersByTime(5_000);
      useTelemetryStore.setState({
        alerts: [alertFor("concourse-e", 257, 84), alertFor("gate-c", 256, 92)],
      });
    });
    expect(region.textContent).toContain("Gate C");
    expect(region.textContent).not.toContain("East Concourse");

    // After the interval elapses it is announced.
    act(() => {
      vi.advanceTimersByTime(ANNOUNCE_INTERVAL_MS);
    });
    expect(region.textContent).toContain("East Concourse");
  });
});
