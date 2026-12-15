// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";

const { signInWithPasswordMock, signUpMock } = vi.hoisted(() => ({
  signInWithPasswordMock: vi.fn(),
  signUpMock: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      signInWithPassword: signInWithPasswordMock,
      signUp: signUpMock,
    },
  },
}));

import { sanitizeAuthRedirect } from "@/lib/auth-redirect";
import { Route as AuthRoute } from "@/routes/auth";

describe("sanitizeAuthRedirect", () => {
  it("allows clean same-site relative paths including query and hash", () => {
    expect(sanitizeAuthRedirect("/")).toBe("/");
    expect(sanitizeAuthRedirect("/private-online-yoga?utm_source=x#anchor")).toBe(
      "/private-online-yoga?utm_source=x#anchor",
    );
    expect(sanitizeAuthRedirect("/.lovable/oauth/consent?authorization_id=abc_123")).toBe(
      "/.lovable/oauth/consent?authorization_id=abc_123",
    );
    expect(sanitizeAuthRedirect("/vi/yoga-1-kem-1-online#tu-van")).toBe("/vi/yoga-1-kem-1-online#tu-van");
  });

  it("rejects external origins, protocol-relative, backslash tricks, schemes, and malformed inputs", () => {
    const blocked = [
      "//evil.com",
      "//evil.com/path",
      "/\\evil.com",
      "\\evil.com",
      "/%5cevil.com",
      "/%5Cevil.com",
      "/%2f/evil.com",
      "https://evil.com",
      "http://evil.com/login",
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "/foo\nbar",
      "/foo\r\n",
      "/%E0%A4%A",
      "",
      "   ",
      "   https://evil.com",
      null,
      undefined,
      42,
    ];
    for (const candidate of blocked) {
      expect(sanitizeAuthRedirect(candidate), `failed on ${String(candidate)}`).toBe("/");
    }
  });
});

describe("/auth route same-site redirect handling", () => {
  let assignMock: ReturnType<typeof vi.fn>;
  let restoreLocation: (() => void) | null = null;
  let searchSpy: ReturnType<typeof vi.spyOn> | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
    signInWithPasswordMock.mockResolvedValue({ error: null });
    signUpMock.mockResolvedValue({ error: null });

    assignMock = vi.fn();
    const origLocation = window.location;
    const origDesc = Object.getOwnPropertyDescriptor(window, "location");
    const cloned = new Proxy(origLocation, {
      get(target, prop) {
        if (prop === "assign") return assignMock;
        const val = Reflect.get(target, prop);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
    Object.defineProperty(window, "location", {
      configurable: true,
      writable: true,
      value: cloned,
    });
    restoreLocation = () => {
      if (origDesc) Object.defineProperty(window, "location", origDesc);
    };
  });

  afterEach(() => {
    cleanup();
    searchSpy?.mockRestore();
    searchSpy = null;
    restoreLocation?.();
    restoreLocation = null;
  });

  it("sanitizes unsafe destinations and preserves OAuth consent in validateSearch", () => {
    const validate = (AuthRoute as any).options.validateSearch as (s: Record<string, unknown>) => { next: string };
    expect(validate({ next: "/.lovable/oauth/consent?authorization_id=abc_123" })).toEqual({
      next: "/.lovable/oauth/consent?authorization_id=abc_123",
    });
    expect(validate({ next: "/\\evil.com" })).toEqual({ next: "/" });
    expect(validate({ next: "//evil.com" })).toEqual({ next: "/" });
    expect(validate({ next: "https://evil.com" })).toEqual({ next: "/" });
  });

  it("preserves normal sign-in and OAuth consent return flow on sign in", async () => {
    const AuthPage = (AuthRoute as any).options.component as React.ComponentType;
    searchSpy = vi.spyOn(AuthRoute as any, "useSearch").mockReturnValue({
      next: "/.lovable/oauth/consent?authorization_id=abc_123",
    });

    const { container } = render(React.createElement(AuthPage));
    expect(container.querySelector("main")).toBeNull();
    expect(container.querySelector("section")?.className).toContain("pt-28");
    fireEvent.change(container.querySelector('input[type="email"]')!, { target: { value: "member@example.com" } });
    fireEvent.change(container.querySelector('input[type="password"]')!, { target: { value: "Password123!" } });
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(() => {
      expect(signInWithPasswordMock).toHaveBeenCalledWith({
        email: "member@example.com",
        password: "Password123!",
      });
      expect(assignMock).toHaveBeenCalledWith("/.lovable/oauth/consent?authorization_id=abc_123");
    });
  });

  it("enforces same-site sanitization at submit sink even if search state contained an unsafe path", async () => {
    const AuthPage = (AuthRoute as any).options.component as React.ComponentType;
    searchSpy = vi.spyOn(AuthRoute as any, "useSearch").mockReturnValue({
      next: "/\\evil.com",
    });

    const { container } = render(React.createElement(AuthPage));
    expect(container.querySelector("main")).toBeNull();
    expect(container.querySelector("section")?.className).toContain("pt-28");
    fireEvent.change(container.querySelector('input[type="email"]')!, { target: { value: "member@example.com" } });
    fireEvent.change(container.querySelector('input[type="password"]')!, { target: { value: "Password123!" } });
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(() => {
      expect(assignMock).toHaveBeenCalledWith("/");
    });
  });

  it("builds safe same-origin emailRedirectTo on sign-up", async () => {
    const AuthPage = (AuthRoute as any).options.component as React.ComponentType;
    searchSpy = vi.spyOn(AuthRoute as any, "useSearch").mockReturnValue({
      next: "/\\evil.com",
    });

    const { container, getByRole } = render(React.createElement(AuthPage));
    fireEvent.click(getByRole("button", { name: /Need an account\? Sign up/i }));
    fireEvent.change(container.querySelector('input[type="email"]')!, { target: { value: "new@example.com" } });
    fireEvent.change(container.querySelector('input[type="password"]')!, { target: { value: "Password123!" } });
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(() => {
      expect(signUpMock).toHaveBeenCalledWith({
        email: "new@example.com",
        password: "Password123!",
        options: { emailRedirectTo: `${window.location.origin}/` },
      });
    });
  });

  it("resets password visibility and content when switching to signup", () => {
    const Page = AuthRoute.options.component as React.ComponentType;
    searchSpy = vi.spyOn(AuthRoute as any, "useSearch").mockReturnValue({ next: "/" });
    const { getByRole, getByLabelText } = render(React.createElement(Page));
    const input = getByLabelText("Password") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "example-only" } });
    fireEvent.click(getByRole("button", { name: "Show password" }));
    expect(input.type).toBe("text");
    fireEvent.click(getByRole("button", { name: /Need an account/ }));
    expect(input.type).toBe("password");
    expect(input.value).toBe("");
  });

  it("recovers after a connection failure without showing raw provider errors", async () => {
    const Page = AuthRoute.options.component as React.ComponentType;
    searchSpy = vi.spyOn(AuthRoute as any, "useSearch").mockReturnValue({ next: "/" });
    signInWithPasswordMock.mockRejectedValueOnce(new Error("internal provider details"));
    const { container, getByRole } = render(React.createElement(Page));
    fireEvent.submit(container.querySelector("form")!);
    await waitFor(() => expect(getByRole("alert").textContent).toContain("connection"));
    expect(container.textContent).not.toContain("internal provider details");
    expect(container.querySelector("button[type=submit]")?.hasAttribute("disabled")).toBe(false);
    expect(assignMock).not.toHaveBeenCalled();
  });
});
