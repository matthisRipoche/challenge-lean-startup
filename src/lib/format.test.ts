import { describe, expect, it } from "vitest";

import { pluralize } from "@/lib/format";

describe("pluralize", () => {
  it("garde le singulier pour 0 et 1", () => {
    expect(pluralize(0, "équipe")).toBe("0 équipe");
    expect(pluralize(1, "équipe")).toBe("1 équipe");
  });

  it("met le pluriel à partir de 2", () => {
    expect(pluralize(2, "équipe")).toBe("2 équipes");
  });

  it("accepte un pluriel irrégulier", () => {
    expect(pluralize(3, "journal", "journaux")).toBe("3 journaux");
  });
});
