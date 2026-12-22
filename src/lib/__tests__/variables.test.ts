import { describe, expect, it } from "vitest";
import { extractVariables, fillVariables, insertAtCursor, splitVariables, whatsappMapping } from "../variables";

describe("variables", () => {
  it("extracts unique names in order", () => {
    expect(extractVariables("Hi {{ first_name }}, {{site_name}}", "{{first_name}} {{order_id}}")).toEqual([
      "first_name",
      "site_name",
      "order_id",
    ]);
  });

  it("splits for highlighting", () => {
    expect(splitVariables("Hi {{x}}!")).toEqual([{ text: "Hi " }, { text: "{{x}}", variable: "x" }, { text: "!" }]);
  });

  it("fills known values and keeps unknown ones", () => {
    expect(fillVariables("Hi {{a}} {{b}}", { a: "Asha" })).toBe("Hi Asha {{b}}");
  });

  it("builds the Meta positional mapping", () => {
    expect(whatsappMapping("Hi {{first_name}}, {{site_name}} misses {{first_name}}!")).toEqual({
      mapping: { "1": "first_name", "2": "site_name" },
      metaBody: "Hi {{1}}, {{2}} misses {{1}}!",
    });
  });

  it("inserts at the caret", () => {
    const el = { selectionStart: 3, selectionEnd: 3 } as HTMLInputElement;
    expect(insertAtCursor(el, "Hi !", "{{x}}")).toEqual({ value: "Hi {{x}}!", caret: 8 });
  });
});
