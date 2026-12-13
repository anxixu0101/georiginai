// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router";
import SubscribeForm from "./components/SubscribeForm";
import GameplayVideo from "./components/home/GameplayVideo";
import Navbar from "./components/Navbar";
import { readFileSync } from "node:fs";
import path from "node:path";
import { subscribeWithMailerLite } from "./lib/mailerlite";

beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
  );
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
    window.setTimeout(() => callback(0), 0)
  );
  vi.stubGlobal("cancelAnimationFrame", window.clearTimeout);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("subscription UI", () => {
  it("rejects invalid addresses without submitting", () => {
    const submit = vi.fn();
    render(<SubscribeForm onSubscribe={submit} />);
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "invalid" },
    });
    fireEvent.click(screen.getByRole("button"));
    expect(
      screen.getByText("Please enter a valid email address.")
    ).toBeTruthy();
    expect(submit).not.toHaveBeenCalled();
  });
  it("shows submitting and waits for confirmation before success", async () => {
    let confirm!: () => void;
    const submit = vi.fn(
      () =>
        new Promise<void>(resolve => {
          confirm = resolve;
        })
    );
    render(<SubscribeForm onSubscribe={submit} />);
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "controlled@example.com" },
    });
    fireEvent.click(screen.getByRole("button"));
    expect((screen.getByRole("button") as HTMLButtonElement).disabled).toBe(
      true
    );
    expect(screen.getByText("Joining…")).toBeTruthy();
    confirm();
    await waitFor(() =>
      expect(screen.getByText(/You’re on the list/)).toBeTruthy()
    );
    expect(submit).toHaveBeenCalledOnce();
  });
  it("shows failure and permits retry", async () => {
    const submit = vi
      .fn()
      .mockRejectedValueOnce(new Error("timeout"))
      .mockResolvedValueOnce(undefined);
    render(<SubscribeForm onSubscribe={submit} />);
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "controlled@example.com" },
    });
    fireEvent.click(screen.getByRole("button"));
    await waitFor(() =>
      expect(screen.getByText(/We couldn’t confirm/)).toBeTruthy()
    );
    fireEvent.click(screen.getByRole("button"));
    await waitFor(() =>
      expect(screen.getByText(/You’re on the list/)).toBeTruthy()
    );
    expect(submit).toHaveBeenCalledTimes(2);
  });
});

describe("MailerLite bridge (local simulation, no network submission)", () => {
  function embed() {
    const root = document.createElement("div");
    root.id = "mlb2-35246848";
    root.innerHTML =
      '<input type="email"><button type="submit">Subscribe</button>';
    document.body.append(root);
    return root;
  }
  it("forwards the email and resolves only on the official callback event", async () => {
    const root = embed();
    const click = vi.spyOn(root.querySelector("button")!, "click");
    const request = subscribeWithMailerLite("controlled@example.com");
    expect(root.querySelector("input")!.value).toBe("controlled@example.com");
    expect(click).toHaveBeenCalledOnce();
    window.dispatchEvent(new CustomEvent("ml:subscribed"));
    await expect(request).resolves.toBeUndefined();
    root.remove();
  });
  it("fails when the embed is missing", async () => {
    await expect(
      subscribeWithMailerLite("controlled@example.com")
    ).rejects.toThrow("not available");
  });
  it("times out without a success callback", async () => {
    vi.useFakeTimers();
    const root = embed();
    const request = subscribeWithMailerLite("controlled@example.com");
    const assertion = expect(request).rejects.toThrow("timed out");
    await vi.advanceTimersByTimeAsync(12000);
    await assertion;
    root.remove();
  });
});

it("loads the specified video on click and retains the Shorts fallback", () => {
  const { container } = render(<GameplayVideo />);
  expect(container.querySelector("iframe")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /Play the early/ }));
  const player = screen.getByTitle("Easing-Point — Early Prototype Demo");
  expect(player.getAttribute("src")).toContain(
    "/embed/q0WvfenTqc0?autoplay=1&playsinline=1"
  );
  expect(player.hasAttribute("allowfullscreen")).toBe(true);
  expect(document.activeElement).toBe(player);
  expect(screen.getByRole("link").getAttribute("href")).toBe(
    "https://www.youtube.com/shorts/q0WvfenTqc0"
  );
});

it("renders the Sunny homepage with a single local-only signup and no Contact link", () => {
  const dir = path.resolve("../../EP-Sunny-01-VSCode/EP-Sunny-01/dist");
  const source = (file: string) => readFileSync(path.join(dir, file), "utf8");
  const html = new DOMParser().parseFromString(source("index.html"), "text/html");
  document.body.innerHTML = html.body.innerHTML;
  try {
    new Function(source("page.js"))();
    new Function(source("site.js"))();
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getByRole("heading", { name: "Easing-Point" })).toBeTruthy();
    expect(document.querySelectorAll(".hero canvas")).toHaveLength(1);
    expect(document.querySelectorAll("[data-reel]")).toHaveLength(4);
    expect(document.querySelectorAll("#games .pick")).toHaveLength(3);
    expect(document.querySelectorAll("form")).toHaveLength(1);
    expect(document.querySelector('a[href^="mailto:"]')).toBeNull();
    expect(screen.queryByText("Contact")).toBeNull();
    expect(screen.getByText("Discord").getAttribute("href")).toBe("https://discord.gg/s8bqAQeaXa");
    expect(document.querySelector("#demo a")?.getAttribute("href")).toContain("BEP0GLvBCOI");
    expect(document.querySelector("#mlb2-35246848")).toBeNull();
    const form = document.querySelector("form")!;
    fireEvent.submit(form);
    expect(screen.getByText("Enter a valid email address.")).toBeTruthy();
    fireEvent.input(screen.getByRole("textbox"), { target: { value: "test@example.com" } });
    fireEvent.submit(form);
    expect(screen.getByText(/Preview complete/)).toBeTruthy();
  } finally {
    document.body.replaceChildren();
  }
});

it("uses preview mode on the React pages too", () => {
  render(<SubscribeForm />);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "test@example.com" } });
  fireEvent.click(screen.getByRole("button"));
  expect(screen.getByText(/Preview complete/)).toBeTruthy();
});

it("opens the mobile menu, traps Tab and restores focus on Escape", async () => {
  render(
    <MemoryRouter>
      <Navbar />
    </MemoryRouter>
  );
  const toggle = screen.getByRole("button", { name: "Open navigation" });
  toggle.focus();
  fireEvent.click(toggle);
  const mobile = screen.getByRole("navigation", { name: "Mobile navigation" });
  const links = mobile.querySelectorAll("a");
  await waitFor(() => expect(document.activeElement).toBe(links[0]));
  links[links.length - 1].focus();
  fireEvent.keyDown(document, { key: "Tab" });
  expect(document.activeElement).toBe(toggle);
  fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
  expect(document.activeElement).toBe(links[links.length - 1]);
  fireEvent.keyDown(document, { key: "Escape" });
  await waitFor(() =>
    expect(
      screen.queryByRole("navigation", { name: "Mobile navigation" })
    ).toBeNull()
  );
  expect(document.activeElement).toBe(toggle);
});

it("links from articles to the separate homepage and its signup form", () => {
  render(
    <MemoryRouter initialEntries={["/devlog/2026-07-03"]}>
      <Navbar />
    </MemoryRouter>
  );
  expect(screen.getByRole("link", { name: /Launch updates/ }).getAttribute("href")).toBe("/#signup");
  expect(screen.getByRole("link", { name: "Console" }).getAttribute("href")).toBe("/");
  expect(screen.queryByText("Contact")).toBeNull();
});
