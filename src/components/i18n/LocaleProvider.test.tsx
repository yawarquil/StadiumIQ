import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { LocaleProvider, useI18n } from "./LocaleProvider";

function Probe() {
  const { locale, dict, dir, setLocale } = useI18n();
  return (
    <div>
      <p data-testid="locale">{locale}</p>
      <p data-testid="dir">{dir}</p>
      <p data-testid="app-name">{dict.common.appName}</p>
      <p data-testid="alerts-title">{dict.alerts.feedTitle}</p>
      <button
        onClick={() => {
          setLocale("ar");
        }}
      >
        to-arabic
      </button>
      <button
        onClick={() => {
          setLocale("es");
        }}
      >
        to-spanish
      </button>
    </div>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.lang = "en";
  document.documentElement.dir = "ltr";
});

describe("LocaleProvider", () => {
  it("defaults to English LTR", () => {
    render(
      <LocaleProvider>
        <Probe />
      </LocaleProvider>,
    );

    expect(screen.getByTestId("locale").textContent).toBe("en");
    expect(screen.getByTestId("dir").textContent).toBe("ltr");
  });

  it("switches to Arabic and flips the document to RTL", async () => {
    const user = userEvent.setup();
    render(
      <LocaleProvider>
        <Probe />
      </LocaleProvider>,
    );

    await user.click(screen.getByRole("button", { name: "to-arabic" }));

    expect(screen.getByTestId("dir").textContent).toBe("rtl");
    expect(document.documentElement.dir).toBe("rtl");
    expect(document.documentElement.lang).toBe("ar");
    // Dictionary actually switches; brand stays untranslated.
    expect(screen.getByTestId("app-name").textContent).toBe("StadiumIQ");
    expect(screen.getByTestId("alerts-title").textContent).not.toBe("Alert feed");
  });

  it("persists the chosen locale for the next visit", async () => {
    const user = userEvent.setup();
    render(
      <LocaleProvider>
        <Probe />
      </LocaleProvider>,
    );

    await user.click(screen.getByRole("button", { name: "to-spanish" }));

    expect(window.localStorage.getItem("stadiumiq.locale.v1")).toBe("es");
  });
});
