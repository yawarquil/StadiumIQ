import { beforeEach, describe, expect, it } from "vitest";
import { createInitialState, tick } from "@/lib/simulation/engine";
import { buildSnapshot } from "@/lib/telemetry/snapshot";
import { HALFTIME_END_MIN } from "@/lib/simulation/timeline";
import { getDictionary } from "@/lib/i18n";
import { MOCK_TEMPLATES } from "./mockTemplates";
import { mockTriage } from "./triage";
import { buildAskOpsAnswer } from "./askOps";
import { buildHandover } from "./handover";
import {
  addAnnouncement,
  listAnnouncements,
  resetAnnouncementsForTest,
} from "@/lib/announcements/store";
import {
  addIncident,
  listIncidents,
  nextIncidentId,
  resetIncidentsForTest,
} from "@/lib/incidents/store";
import { announceResultSchema, matchAnnouncementTemplate, mockAnnounce } from "./announce";

function snapshotAt(minute: number) {
  let state = createInitialState(2026);
  for (let i = 0; i < minute; i++) state = tick(state);
  return buildSnapshot(state);
}

const surgeSnapshot = snapshotAt(HALFTIME_END_MIN + 14);

beforeEach(() => {
  resetIncidentsForTest();
  resetAnnouncementsForTest();
});

describe("buildAskOpsAnswer", () => {
  it("lists zones trending over a threshold with chart data", () => {
    const result = buildAskOpsAnswer("Which gates are trending over 80%?", "en", {
      telemetry: surgeSnapshot,
    });
    expect(result.answer).toContain("Gate C");
    expect(result.chart?.bars.some((bar) => bar.label === "Gate C")).toBe(true);
  });

  it("answers the no-zones-over case honestly", () => {
    const calm = snapshotAt(20);
    const result = buildAskOpsAnswer("anything over 95%?", "en", { telemetry: calm });
    expect(result.answer).toBe("Nothing is above 95% right now.");
    expect(result.chart).toBeUndefined();
  });

  it("compares concession waits east vs west with a two-bar chart", () => {
    const result = buildAskOpsAnswer("compare concession wait times east vs west", "en", {
      telemetry: surgeSnapshot,
    });
    expect(result.answer).toContain("East Concourse");
    expect(result.answer).toContain("West Concourse");
    expect(result.chart?.bars).toHaveLength(2);
  });

  it("summarizes incidents through the allowlisted tool", () => {
    const id = nextIncidentId();
    const record = {
      id,
      category: "crowd" as const,
      zoneId: "gate-c",
      description: "Crowd pressure building at east gate",
      createdMinute: 250,
      source: "ops" as const,
      status: "open" as const,
    };
    addIncident({ ...record, triage: mockTriage(record, []) });

    const result = buildAskOpsAnswer("any incidents?", "en", {
      telemetry: surgeSnapshot,
      incidents: listIncidents(),
    });
    expect(result.answer).toContain("1 incidents logged");
    expect(result.answer).toContain(id);
  });

  it("answers in the requested locale", () => {
    const result = buildAskOpsAnswer("¿qué zonas superan el 80%?", "es", {
      telemetry: surgeSnapshot,
    });
    expect(result.answer).toContain("Puerta C");
  });

  it("falls back with guidance for unknown questions", () => {
    const result = buildAskOpsAnswer("what's for dinner?", "en", { telemetry: surgeSnapshot });
    expect(result.answer).toContain("live occupancy");
  });
});

describe("buildHandover", () => {
  it("digests peaks, breaches and incidents into a localized briefing", () => {
    const history = [
      { minute: 180, zonesPct: { "gate-c": 55, "bowl-n": 90 } },
      { minute: 240, zonesPct: { "gate-c": 92, "bowl-n": 95 } },
      { minute: 300, zonesPct: { "gate-c": 40, "bowl-n": 70 } },
    ];
    const record = {
      id: "INC-101",
      category: "crowd" as const,
      zoneId: "gate-c",
      description: "Crowd pressure at gate",
      createdMinute: 250,
      source: "ops" as const,
      status: "open" as const,
    };
    const briefing = buildHandover(history, [{ ...record, triage: mockTriage(record, []) }], "en");

    expect(briefing.fromMinute).toBe(180);
    expect(briefing.toMinute).toBe(300);
    expect(briefing.peaks[0]?.zoneId).toBe("bowl-n");
    expect(briefing.peaks[0]?.pct).toBe(95);
    expect(briefing.breachedZones).toContain("gate-c");
    expect(briefing.incidents[0]?.id).toBe("INC-101");
    expect(briefing.recommendation).toContain("North Stand");
  });
});

describe("announce pipeline", () => {
  it("recognizes the gate congestion intent and fills both gate slots in six locales", () => {
    const matched = matchAnnouncementTemplate(
      "Gate C is congested. Please use Gate D for faster entry.",
    );
    expect(matched?.templateId).toBe("gate-congestion");
    expect(matched?.translations.en).toContain("Gate C");
    expect(matched?.translations.en).toContain("Gate D");
    expect(matched?.translations.es).toContain("Puerta C");
    expect(matched?.translations.ar).toContain("البوابة C");
    expect(matched?.translations.de).toContain("Tor C");
  });

  it("passes tone review for calm copy and validates against the schema", () => {
    const result = mockAnnounce("Gate C is congested. Please use Gate D for faster entry.");
    expect(result.toneCheck.verdict).toBe("clear");
    expect(() => announceResultSchema.parse(JSON.parse(JSON.stringify(result)))).not.toThrow();
  });

  it("flags all-caps shouting", () => {
    const result = mockAnnounce("GATE C IS VERY CONGESTED PLEASE USE GATE D RIGHT NOW");
    expect(result.toneCheck.verdict).toBe("review");
    expect(result.toneCheck.notes.join(" ")).toContain("all-caps");
  });

  it("never fake-translates unrecognized text", () => {
    const result = mockAnnounce("The mascot parade starts at the north plaza soon");
    expect(result.toneCheck.verdict).toBe("review");
    expect(result.translations.es).toBe(result.translations.en);
    expect(result.toneCheck.notes.join(" ")).toContain("Offline demo mode");
  });

  it("reads Arabic gate references via the shared parser", () => {
    // Regression guard for the shared gate parser: the PA studio previously
    // omitted بوابة, so an Arabic gate reference silently defaulted to Gate C.
    const matched = matchAnnouncementTemplate("Congested — avoid البوابة A, use البوابة B.");
    expect(matched?.templateId).toBe("gate-congestion");
    expect(matched?.translations.en).toContain("Gate A");
    expect(matched?.translations.en).toContain("Gate B");
  });
});

describe("server stores", () => {
  it("incident store caps, orders newest-first and issues sequential ids", () => {
    const first = nextIncidentId();
    const second = nextIncidentId();
    expect(first).toBe("INC-101");
    expect(second).toBe("INC-102");

    const base = {
      category: "other" as const,
      zoneId: "gate-a",
      description: "test incident description",
      createdMinute: 10,
      source: "ops" as const,
      status: "open" as const,
    };
    addIncident({ ...base, id: first, triage: mockTriage({ ...base, id: first }, []) });
    addIncident({ ...base, id: second, triage: mockTriage({ ...base, id: second }, []) });
    expect(listIncidents()[0]?.id).toBe(second);
  });

  it("announcement store keeps the latest ten, newest first", () => {
    const translations = {
      en: "t",
      es: "t",
      fr: "t",
      ar: "t",
      pt: "t",
      de: "t",
    };
    for (let i = 0; i < 12; i++) {
      addAnnouncement(100 + i, translations);
    }
    const list = listAnnouncements();
    expect(list).toHaveLength(10);
    expect(list[0]?.simMinute).toBe(111);
  });
});

describe("buildAskOpsAnswer — additional intents", () => {
  it("ranks the busiest zones with a chart", () => {
    const result = buildAskOpsAnswer("what are the busiest zones?", "en", {
      telemetry: surgeSnapshot,
    });
    expect(result.answer).toContain("Busiest right now");
    expect(result.chart?.bars.length).toBeGreaterThan(2);
  });

  it("summarizes gate queues for queue-flavored questions", () => {
    const result = buildAskOpsAnswer("how are the gate queues?", "en", {
      telemetry: surgeSnapshot,
    });
    expect(result.chart?.bars).toHaveLength(8);
  });
});

describe("announce pipeline — more templates and tone rules", () => {
  it("fills the kickoff-delay template with the detected minute count", () => {
    const matched = matchAnnouncementTemplate("Kickoff is delayed by 20 minutes due to weather");
    expect(matched?.templateId).toBe("kickoff-delay");
    expect(matched?.translations.en).toContain("20 minutes");
    expect(matched?.translations.de).toContain("20 Minuten");
  });

  it("recognizes egress guidance", () => {
    const matched = matchAnnouncementTemplate("Reminder about trains after the match");
    expect(matched?.templateId).toBe("egress-guidance");
  });

  it("notes over-long announcements and safety-critical wording", () => {
    const long = mockAnnounce("please " + "stay calm and ".repeat(20) + "do not panic");
    expect(long.toneCheck.verdict).toBe("review");
    expect(long.toneCheck.notes.join(" ")).toContain("200 characters");
    expect(long.toneCheck.notes.join(" ")).toContain("safety");
  });
});

describe("buildHandover — empty window", () => {
  it("degrades gracefully with no history and no incidents", () => {
    const briefing = buildHandover([], [], "en");
    expect(briefing.fromMinute).toBe(0);
    expect(briefing.toMinute).toBe(0);
    expect(briefing.peaks).toHaveLength(0);
    expect(briefing.recommendation.length).toBeGreaterThan(10);
  });
});

describe("localized copilot suggestions route to real intents in every language", () => {
  const locales = ["en", "es", "fr", "ar", "pt", "de"] as const;

  it("suggestion 1 (threshold scan) never falls through to the fallback", () => {
    for (const locale of locales) {
      const dict = getDictionary(locale);
      const result = buildAskOpsAnswer(dict.ops.askSuggestion1, locale, {
        telemetry: surgeSnapshot,
      });
      expect(result.chart, `${locale}: expected a chart for the threshold scan`).toBeDefined();
    }
  });

  it("suggestion 2 (east vs west comparison) yields the two-bar chart", () => {
    for (const locale of locales) {
      const dict = getDictionary(locale);
      const result = buildAskOpsAnswer(dict.ops.askSuggestion2, locale, {
        telemetry: surgeSnapshot,
      });
      expect(result.chart?.bars, `${locale}: expected east/west bars`).toHaveLength(2);
    }
  });

  it("suggestion 3 (incident log) reports the empty log honestly", () => {
    for (const locale of locales) {
      const dict = getDictionary(locale);
      const templates = MOCK_TEMPLATES[locale];
      const result = buildAskOpsAnswer(dict.ops.askSuggestion3, locale, {
        telemetry: surgeSnapshot,
      });
      expect(result.answer, `${locale}: expected the incidents-none answer`).toBe(
        templates.askIncidentsNone,
      );
    }
  });
});
