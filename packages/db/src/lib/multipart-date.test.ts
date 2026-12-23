import { describe, expect, it } from "vitest";

import { strToMultipart } from "./multipart-date";

const CURRENT_YEAR = 2026;
const EN_US = { currentYear: CURRENT_YEAR };

describe("strToMultipart, as the Zotero client stores a date field", () => {
  it.each([
    ["2021-05-13", "2021-05-13 2021-05-13"],
    ["2021/2026", "2021-00-00 2021/2026"],
    ["2021-05/2021-06", "2021-05-00 2021-05/2021-06"],
    ["2004-06~", "2004-06-00 2004-06~"],
    ["ca. 1900", "1900-00-00 ca. 1900"],
    ["429 CE", "0429-00-00 429 CE"],
    ["-500/-750", "0000-00-00 -500/-750"],
    ["500-750 BCE", "0000-00-00 500-750 BCE"],
    ["1996-1995", "1996-00-00 1996-1995"],
    ["-0429", "0000-00-00 -0429"],
    ["429 BCE", "0000-00-00 429 BCE"],
  ])(
    "gives %j the multipart value of Zotero's strToMultipart test",
    (value, multipart) => {
      expect(strToMultipart(value, EN_US)).toBe(multipart);
    },
  );

  it.each([
    ["2021-22", "2021-00-00 2021-22"],
    ["1995-05", "1995-05-00 1995-05"],
    ["1995–1996", "1995-00-00 1995–1996"],
    ["~1995", "1995-00-00 ~1995"],
    ["AD 429-500", "0429-00-00 AD 429-500"],
    ["2024-02-29", "2024-02-29 2024-02-29"],
  ])(
    "sorts %j by the start that Zotero's parseEDTF test gives",
    (value, multipart) => {
      expect(strToMultipart(value, EN_US)).toBe(multipart);
    },
  );

  it.each([
    ["June 26, 2010", "2010-06-26 June 26, 2010"],
    ["26 June 2010", "2010-06-26 26 June 2010"],
    ["001", "0001-00-00 001"],
    ["0012", "0012-00-00 0012"],
    ["0123", "0123-00-00 0123"],
    ["01/01/08", "2008-01-01 01/01/08"],
    ["1/1/68", "1968-01-01 1/1/68"],
    ["1/1/19", "2019-01-01 1/1/19"],
    ["8/2020", "2020-08-00 8/2020"],
    ["08/2020", "2020-08-00 08/2020"],
    ["1", "0000-01-00 1"],
    ["25", "0000-00-25 25"],
  ])("reads %j as Zotero's strToDate test does", (value, multipart) => {
    expect(strToMultipart(value, EN_US)).toBe(multipart);
  });

  it.each([
    ["2021/11/05 05:49", "2021-11-05 2021/11/05 05:49"],
    ["November 2019", "2019-11-00 November 2019"],
    ["forthcoming", "0000-00-00 forthcoming"],
    ["Spring 2020", "2020-00-00 Spring 2020"],
    ["3rd March 2001", "2001-03-03 3rd March 2001"],
    ["März 2020", "2020-00-00 März 2020"],
  ])("gives %j a prefix the readers parse", (value, multipart) => {
    expect(strToMultipart(value, EN_US)).toBe(multipart);
  });

  it("places a two-digit year by the current year", () => {
    expect(strToMultipart("1/1/30", { currentYear: 2026 })).toBe(
      "1930-01-01 1/1/30",
    );
    expect(strToMultipart("1/1/30", { currentYear: 2031 })).toBe(
      "2030-01-01 1/1/30",
    );
  });
});
