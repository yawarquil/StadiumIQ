import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { ConciergeChat } from "./ConciergeChat";

/** Build a fetch Response that streams SSE frames like the chat route. */
function sseResponse(frames: readonly Record<string, unknown>[]): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const frame of frames) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(frame)}\n\n`));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { "Content-Type": "text/event-stream" },
  });
}

function renderChat() {
  return render(
    <LocaleProvider>
      <ConciergeChat />
    </LocaleProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ConciergeChat", () => {
  it("shows suggested questions before the first message", () => {
    renderChat();
    expect(
      screen.getByRole("button", { name: "Which gate has the shortest line?" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "What's the bag policy?" })).toBeInTheDocument();
  });

  it("renders streamed chunks progressively into the assistant bubble", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        sseResponse([
          { type: "chunk", text: "Certified halal food " },
          { type: "chunk", text: "is available at the Halal Kitchen." },
          { type: "done" },
        ]),
      );

    const user = userEvent.setup();
    renderChat();

    await user.type(screen.getByLabelText("Your question"), "Where can I find halal food?");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByText(/Certified halal food is available/)).toBeInTheDocument();
    expect(screen.getByText("Where can I find halal food?")).toBeInTheDocument();

    const [, init] = fetchMock.mock.calls[0] ?? [];
    const rawBody = typeof init?.body === "string" ? init.body : "{}";
    const body = JSON.parse(rawBody) as { message: string; locale: string };
    expect(body.message).toBe("Where can I find halal food?");
    expect(body.locale).toBe("en");
  });

  it("shows the rate-limit message with the Retry-After value", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "rate-limited" }), {
        status: 429,
        headers: { "Retry-After": "42" },
      }),
    );

    const user = userEvent.setup();
    renderChat();

    await user.type(screen.getByLabelText("Your question"), "hello");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(
      await screen.findByText("You're sending requests too quickly. Wait 42s and retry."),
    ).toBeInTheDocument();
  });

  it("renders hostile model output as inert text, never as HTML (A03/XSS)", async () => {
    const xss = '<img src=x onerror="window.__pwned=1"> <script>window.__pwned=2</script> hi';
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      sseResponse([
        { type: "chunk", text: xss },
        { type: "done" },
      ]),
    );

    const user = userEvent.setup();
    const { container } = renderChat();
    await user.type(screen.getByLabelText("Your question"), "hello");
    await user.click(screen.getByRole("button", { name: "Send" }));

    // The payload appears as a literal text node…
    expect(await screen.findByText(/onerror=.*window\.__pwned=1/)).toBeInTheDocument();
    // …and no live element was ever created from it.
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("script")).toBeNull();
    expect((window as unknown as { __pwned?: number }).__pwned).toBeUndefined();
  });

  it("degrades to a labeled error bubble when the stream fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      sseResponse([
        { type: "chunk", text: "Partial " },
        { type: "error", code: "timeout" },
      ]),
    );

    const user = userEvent.setup();
    renderChat();

    await user.type(screen.getByLabelText("Your question"), "hello");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(
      await screen.findByText("The AI service is busy right now. Try again in a moment."),
    ).toBeInTheDocument();
  });
});
