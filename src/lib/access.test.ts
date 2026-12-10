import { describe, expect, it } from "vitest";

import { getAccessStatus } from "./access";

const now = new Date("2026-12-09");
const consent = { grantedAt: new Date("2026-12-01") };

describe("getAccessStatus", () => {
  it("laisse passer un adulte sans accord", () => {
    expect(getAccessStatus({ birthDate: new Date("2000-01-01") }, null, now)).toBe("ok");
  });
  it("bloque avant 15 ans sans accord", () => {
    expect(getAccessStatus({ birthDate: new Date("2012-01-01") }, null, now)).toBe("accord-parental-requis");
  });
  it("laisse passer avant 15 ans avec accord", () => {
    expect(getAccessStatus({ birthDate: new Date("2012-01-01") }, consent, now)).toBe("ok");
  });
  it("bloque à 14 ans et 364 jours", () => {
    expect(getAccessStatus({ birthDate: new Date("2011-12-10") }, null, now)).toBe("accord-parental-requis");
  });
  it("laisse passer à 15 ans pile sans accord", () => {
    expect(getAccessStatus({ birthDate: new Date("2011-12-09") }, null, now)).toBe("ok");
  });
});
