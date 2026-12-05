import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { I18nProvider, useI18n } from "./I18nProvider.tsx";

function Probe() {
  const { locale, setLocale } = useI18n();
  return (
    <button type="button" onClick={() => setLocale("de")}>
      {locale}
    </button>
  );
}

afterEach(() => vi.restoreAllMocks());

test("renders and switches language when storage is blocked", () => {
  const blocked = () => {
    throw new DOMException("The operation is insecure.", "SecurityError");
  };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);

  render(
    <I18nProvider>
      <Probe />
    </I18nProvider>,
  );
  fireEvent.click(screen.getByRole("button"));
  expect(screen.getByRole("button").textContent).toBe("de");
});
