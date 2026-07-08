import { beforeEach, describe, expect, it } from "vitest";
import { addAnnouncement, listAnnouncements, resetAnnouncementsForTest } from "./store";
import { type Locale } from "@/lib/i18n/types";

const translations: Readonly<Record<Locale, string>> = {
  en: "t",
  es: "t",
  fr: "t",
  ar: "t",
  pt: "t",
  de: "t",
};

beforeEach(() => {
  resetAnnouncementsForTest();
});

describe("announcements store", () => {
  it("issues sequential PA ids and lists newest first", () => {
    const first = addAnnouncement(200, translations);
    const second = addAnnouncement(201, translations);
    expect(first.id).toBe("PA-1");
    expect(second.id).toBe("PA-2");
    expect(listAnnouncements().map((a) => a.id)).toEqual(["PA-2", "PA-1"]);
  });

  it("caps the feed at 10, dropping the oldest", () => {
    for (let minute = 0; minute < 14; minute++) addAnnouncement(minute, translations);
    const list = listAnnouncements();
    expect(list).toHaveLength(10);
    expect(list[0]?.simMinute).toBe(13); // newest kept
    expect(list[list.length - 1]?.simMinute).toBe(4); // 0–3 dropped
  });
});
