import { describe, expect, it } from "vitest";
import {
  MAX_LEAD_DAYS,
  MIN_LEAD_DAYS,
  addDays,
  deliveryWindow,
  isInDeliveryWindow,
  isValidIsoDate,
  torontoToday,
} from "./dates";

describe("torontoToday", () => {
  it("uses Toronto's calendar day, not UTC's", () => {
    // 03:00 UTC on Jan 11 is still 22:00 on Jan 10 in Toronto.
    expect(torontoToday(new Date("2030-01-11T03:00:00Z"))).toBe("2030-01-10");
    expect(torontoToday(new Date("2030-01-11T06:00:00Z"))).toBe("2030-01-11");
  });

  it("handles daylight saving time", () => {
    // 03:30 UTC on Jul 1 is 23:30 on Jun 30 in Toronto (UTC-4).
    expect(torontoToday(new Date("2030-07-01T03:30:00Z"))).toBe("2030-06-30");
  });
});

describe("addDays", () => {
  it("crosses month, year and leap-day boundaries", () => {
    expect(addDays("2030-01-31", 1)).toBe("2030-02-01");
    expect(addDays("2030-12-31", 1)).toBe("2031-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2030-03-09", 1)).toBe("2030-03-10"); // DST change in Toronto
  });
});

describe("isValidIsoDate", () => {
  it.each(["2030-01-15", "2028-02-29", "2030-12-31"])("accepts %s", (d) => {
    expect(isValidIsoDate(d)).toBe(true);
  });

  it.each(["2030-02-31", "2030-02-29", "2030-13-01", "2030-00-10", "2030-1-15", "15/01/2030", ""])(
    "rejects %s",
    (d) => {
      expect(isValidIsoDate(d)).toBe(false);
    },
  );
});

describe("deliveryWindow", () => {
  const now = new Date("2030-01-10T17:00:00Z"); // noon in Toronto

  it(`runs from ${MIN_LEAD_DAYS} to ${MAX_LEAD_DAYS} days after today in Toronto`, () => {
    expect(deliveryWindow(now)).toEqual({ earliest: "2030-01-11", latest: "2030-02-09" });
  });

  it("is inclusive at both ends", () => {
    expect(isInDeliveryWindow("2030-01-10", now)).toBe(false);
    expect(isInDeliveryWindow("2030-01-11", now)).toBe(true);
    expect(isInDeliveryWindow("2030-02-09", now)).toBe(true);
    expect(isInDeliveryWindow("2030-02-10", now)).toBe(false);
  });

  it("follows Toronto's day even late in the evening there", () => {
    // 23:00 in Toronto on Jan 10 = 04:00 UTC on Jan 11: tomorrow is still Jan 11.
    expect(deliveryWindow(new Date("2030-01-11T04:00:00Z")).earliest).toBe("2030-01-11");
  });
});
