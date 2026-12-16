// @vitest-environment happy-dom
import React, { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { CountryIso2 } from "react-international-phone";
import { SearchablePhoneInput } from "./SearchablePhoneInput";

function Demo({ market, group = false }: { market: CountryIso2; group?: boolean }) {
  const [phone, setPhone] = useState("");
  return <>
    <SearchablePhoneInput value={phone} onChange={setPhone} defaultCountry={market} localFlags={group} />
    <output data-testid="number">{phone}</output>
  </>;
}

afterEach(cleanup);
describe("Phone defaults after first render", () => {
  it.each([["gb", "44"], ["us","1"], ["au","61"], ["in","91"], ["ca","1"]] as const)(
    "sets an untouched prefix for %s", async (market, prefix) => {
      const { rerender } = render(<Demo market="vn" group={market === "ca"} />);
      await waitFor(() => expect(screen.getByTestId("number").textContent).toBe("+84"));
      rerender(<Demo market={market} group={market === "ca"} />);
      await waitFor(() => expect(screen.getByTestId("number").textContent).toBe("+" + prefix));
      expect(screen.getByRole("button").getAttribute("aria-label")).toContain(market.toUpperCase());
      expect(document.activeElement).not.toBe(screen.getByRole("textbox"));
    },
  );

  it("retains all UK digits and removes the trunk zero only on request", async () => {
    render(<Demo market="gb" />);
    const field = screen.getByRole("textbox");
    fireEvent.change(field, { target: { value: "07700900123" } });
    const number = screen.getByTestId("number");
    await waitFor(() => expect(number.textContent).toBe("+4407700900123"));
    fireEvent.click(screen.getByRole("button", { name: "Remove the first 0" }));
    await waitFor(() => expect(field.getAttribute("aria-describedby")).toBeNull());
    expect(number.textContent).toBe("+447700900123");
    expect((field as HTMLInputElement).value.replace(/\D/g, "")).toBe("7700900123");
  });

  it.each([["au", "61"], ["in", "91"], ["vn", "84"]] as const)(
    "offers a manual trunk correction for %s", async (market, prefix) => {
      render(<Demo market={market} />);
      fireEvent.change(screen.getByRole("textbox"), { target: { value: "0412345678" } });
      await waitFor(() => expect(screen.getByTestId("number").textContent).toBe("+" + prefix + "0412345678"));
      fireEvent.click(screen.getByRole("button", { name: "Remove the first 0" }));
      await waitFor(() => expect(screen.getByTestId("number").textContent).toBe("+" + prefix + "412345678"));
    },
  );

  it("keeps the number if a market hint arrives after typing", async () => {
    const { rerender } = render(<Demo market="vn" />);
    const field = screen.getByRole("textbox");
    fireEvent.change(field, { target: { value: "912345678" } });
    const number = screen.getByTestId("number");
    await waitFor(() => expect(number.textContent).toBe("+84912345678"));
    rerender(<Demo market="gb" />);
    expect(number.textContent).toBe("+84912345678");
  });

  it("respects an explicit country selection before typing", async () => {
    const { rerender } = render(<Demo market="vn" />);
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(screen.getByRole("option", { name: /Australia\b/i }));
    rerender(<Demo market="gb" />);
    expect(screen.getByTestId("number").textContent).toBe("+61");
  });
});
