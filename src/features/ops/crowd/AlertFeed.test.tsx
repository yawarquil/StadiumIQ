import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { useTelemetryStore, type CrowdAlert } from "@/components/telemetry/store";
import { AlertFeed } from "./AlertFeed";

const surgeAlert: CrowdAlert = {
  id: "gate-c-256",
  zoneId: "gate-c",
  startedMinute: 256,
  latestPct: 92,
  trend: "up",
  mitigation: {
    kind: "open-gate-redirect",
    zoneId: "gate-c",
    overflowGateId: "gate-d",
    viaConcourseId: "concourse-s",
    estReliefMinutes: 12,
  },
  acknowledged: false,
  resolved: false,
};

function renderFeed() {
  return render(
    <LocaleProvider>
      <AlertFeed />
    </LocaleProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  useTelemetryStore.setState({
    snapshot: null,
    connection: "live",
    alerts: [surgeAlert],
    selectedZoneId: null,
  });
});

describe("AlertFeed", () => {
  it("renders the alert with its localized mitigation suggestion", () => {
    renderFeed();

    expect(screen.getByText("Gate C at 92% capacity")).toBeInTheDocument();
    expect(
      screen.getByText("Open Gate D for overflow and route fans via the South Concourse."),
    ).toBeInTheDocument();
    expect(screen.getByText("Estimated relief: 12 min")).toBeInTheDocument();
  });

  it("acknowledges an alert and persists it for the session", async () => {
    const user = userEvent.setup();
    renderFeed();

    await user.click(screen.getByRole("button", { name: /acknowledge/i }));

    expect(screen.getByText("Acknowledged")).toBeInTheDocument();
    const stored = window.sessionStorage.getItem("stadiumiq.ackedAlerts.v1") ?? "[]";
    expect(JSON.parse(stored)).toContain("gate-c-256");
  });

  it("shows the calm empty state when there are no alerts", () => {
    useTelemetryStore.setState({ alerts: [] });
    renderFeed();

    expect(screen.getByText("No active alerts — all zones nominal.")).toBeInTheDocument();
  });
});
