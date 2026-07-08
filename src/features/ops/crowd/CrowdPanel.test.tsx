import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { createInitialState, tick } from "@/lib/simulation/engine";
import { buildSnapshot, type TelemetrySnapshot } from "@/lib/telemetry/snapshot";
import { useTelemetryStore } from "@/components/telemetry/store";
import { CrowdPanel } from "./CrowdPanel";

function snapshotAt(minute: number): TelemetrySnapshot {
  let state = createInitialState(2026);
  for (let i = 0; i < minute; i++) state = tick(state);
  return buildSnapshot(state);
}

function withZone(
  snapshot: TelemetrySnapshot,
  zoneId: string,
  pct: number,
  trend: "up" | "down" | "flat",
): TelemetrySnapshot {
  return {
    ...snapshot,
    zones: snapshot.zones.map((zone) =>
      zone.id === zoneId
        ? { ...zone, pct, trend, occupancy: Math.round((pct / 100) * zone.capacity) }
        : zone,
    ),
  };
}

function renderPanel() {
  return render(
    <LocaleProvider>
      <CrowdPanel />
    </LocaleProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  useTelemetryStore.setState({
    snapshot: withZone(snapshotAt(150), "concourse-n", 82, "up"),
    connection: "live",
    alerts: [],
    selectedZoneId: null,
  });
});

describe("CrowdPanel heatmap", () => {
  it("exposes every zone as a keyboard-focusable button with a data-rich label", () => {
    renderPanel();

    const zone = screen.getByRole("button", {
      name: "North Concourse, 82% capacity, trending up",
    });
    expect(zone).toBeInTheDocument();
    expect(zone).toHaveAttribute("tabindex", "0");
  });

  it("shows zone details when a zone is activated with the keyboard", async () => {
    const user = userEvent.setup();
    renderPanel();

    const zone = screen.getByRole("button", {
      name: "North Concourse, 82% capacity, trending up",
    });
    zone.focus();
    await user.keyboard("{Enter}");

    const detail = screen.getByTestId("zone-detail");
    expect(within(detail).getByText("North Concourse")).toBeInTheDocument();
    expect(within(detail).getByText(/82%/)).toBeInTheDocument();
  });

  it("toggles to an equivalent data-table view", async () => {
    const user = userEvent.setup();
    renderPanel();

    const tableToggle = screen.getByRole("button", { name: "Show map data as a table" });
    expect(tableToggle).toHaveAttribute("aria-pressed", "false");

    await user.click(tableToggle);

    expect(tableToggle).toHaveAttribute("aria-pressed", "true");
    const table = screen.getByRole("table");
    expect(within(table).getByText("North Concourse")).toBeInTheDocument();
    // 16 zones + header row.
    expect(within(table).getAllByRole("row")).toHaveLength(17);
  });

  it("renders the map region with an accessible name", () => {
    renderPanel();
    expect(screen.getByRole("group", { name: "Interactive stadium map" })).toBeInTheDocument();
  });
});
