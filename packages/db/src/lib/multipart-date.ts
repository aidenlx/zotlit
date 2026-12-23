// Ported from Zotero 11: `strToMultipart`, `strToDate` and `parseEDTF` of
// https://github.com/zotero/utilities/blob/0cb70fd48b6849cf23ddab866b5c2bd315bc274a/date.js
// with the month names and day suffixes of its en-US locale.

import { regex } from "arkregex";

const MONTHS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];
const MONTH_RE = regex.as<
  string,
  { captures: [string, string, string | undefined] }
>(
  `(.*)(?:^|[^\\p{L}]|[\\u{10000}-\\u{10FFFF}])(${MONTHS.join("|")})[^ ]*(?: (.*)$|$)`,
  "iu",
);
const DAY_RE = regex.as<string, { captures: [string, string] }>(
  "\\b([0-9]{1,2})(?:st|nd|rd|th)?\\b(.*)",
  "i",
);

const SLASH_RE = regex.as<
  string,
  {
    captures: [
      string,
      string,
      string | undefined,
      string | undefined,
      string | undefined,
      string | undefined,
      string,
    ];
  }
>(
  "^(.*?)\\b([0-9]{1,4})(?:([\\-\\/\\.\\u5e74])([0-9]{1,2}))?(?:([\\-\\/\\.\\u6708])([0-9]{1,4}))?((?:\\b|[^0-9]).*?)$",
);
const YEAR_RE = regex.as<string, { captures: [string, string, string] }>(
  "^(.*?)\\b((?:circa |around |about |c\\.? ?)?[0-9]{1,4}(?: ?B\\.? ?C\\.?(?: ?E\\.?)?| ?C\\.? ?E\\.?| ?A\\.? ?D\\.?)|[0-9]{3,4})\\b(.*?)$",
  "i",
);
interface DateParts {
  year?: number | string;
  month?: number;
  day?: number;
}

interface Part {
  part: string | undefined;
}

function trimInternal(value: string): string {
  return value.replaceAll(/[\xA0\r\n\s]+/g, " ").trim();
}

function strToDate(input: string, currentYear: number): DateParts {
  const string = trimInternal(input);
  if (!string) return {};

  let date: DateParts = {};
  const parts: Part[] = [];

  const m = SLASH_RE.exec(string);
  if (
    m &&
    (!m[5] || !m[3] || m[3] === m[5] || (m[3] === "年" && m[5] === "月")) &&
    ((m[2] && m[4] && m[6]) || (!m[1] && !m[7]))
  ) {
    let year: string | undefined;
    let month: string | undefined;
    let day: string | undefined;
    if (m[2].length === 3 || m[2].length === 4 || m[3] === "年") {
      [year, month, day] = [m[2], m[4], m[6]];
    } else if (m[2] && !m[4] && m[6]) {
      [month, year] = [m[2], m[6]];
    } else {
      [month, day, year] = [m[2], m[4], m[6]];
    }
    const longYear = !!year && year.length > 2;
    let y = year ? Number.parseInt(year, 10) : undefined;
    let d = day ? Number.parseInt(day, 10) : undefined;
    let mo = month ? Number.parseInt(month, 10) : undefined;
    if (mo !== undefined && mo !== 0 && mo > 12) [d, mo] = [mo, d];

    if (
      (mo === undefined || mo === 0 || mo <= 12) &&
      (d === undefined || d === 0 || d <= 31)
    ) {
      if (y !== undefined && y !== 0 && y < 100 && !longYear) {
        const twoDigitYear = currentYear % 100;
        const century = currentYear - twoDigitYear;
        y = y <= twoDigitYear ? century + y : century - 100 + y;
      }
      date = {};
      if (y !== undefined && y !== 0) date.year = y;
      if (mo !== undefined && mo !== 0) date.month = mo - 1;
      if (d !== undefined && d !== 0) date.day = d;
      parts.push({ part: m[1] }, { part: m[7] });
    } else {
      date = {};
      parts.push({ part: string });
    }
  } else {
    parts.push({ part: string });
  }

  if (date.year === undefined || date.year === "" || date.year === 0) {
    for (const [i, { part }] of parts.entries()) {
      const found = YEAR_RE.exec(String(part));
      if (found) {
        date.year = found[2];
        parts.splice(i, 1, { part: found[1] }, { part: found[3] });
        break;
      }
    }
  }

  if (date.month === undefined) {
    for (const [i, { part }] of parts.entries()) {
      const found = MONTH_RE.exec(String(part));
      if (found) {
        date.month = MONTHS.indexOf(found[2].toLowerCase()) % 12;
        parts.splice(i, 1, { part: found[1] }, { part: found[3] });
        break;
      }
    }
  }

  if (date.day === undefined || date.day === 0) {
    for (const [i, { part }] of parts.entries()) {
      const text = String(part);
      const found = DAY_RE.exec(text);
      if (found) {
        const day = Number.parseInt(found[1], 10);
        if (day <= 31) {
          date.day = day;
          const rest =
            found.index > 0
              ? text.slice(0, found.index) + (found[2] ? ` ${found[2]}` : "")
              : found[2];
          parts.splice(i, 1, { part: rest });
          break;
        }
      }
    }
  }

  if (date.year !== undefined) date.year = `${date.year}`;
  return date;
}

const EDTF_SHAPE_RE = /^-?[0-9]{4}[-0-9~?%]*(?:\/-?[0-9]{4}[-0-9~?%]*)?$/;
const BCE_MARKER = "B\\.?\\s?C\\.?(?:\\s?E\\.?)?";
const CE_MARKER = "C\\.?\\s?E\\.?|A\\.?\\s?D\\.?";
const BCE_MARKER_RE = regex(`^${BCE_MARKER}$`, "i");
const ERA_YEAR_RE = regex.as<
  string,
  { captures: [string | undefined, string, string | undefined] }
>(
  `^(?:(${CE_MARKER})\\s*)?([0-9]{1,4})(?:\\s*(${BCE_MARKER}|${CE_MARKER}))?$`,
  "i",
);
const ERA_RANGE_RE = regex.as<
  string,
  {
    captures: [
      string | undefined,
      string,
      string | undefined,
      string,
      string | undefined,
    ];
  }
>(
  `^(?:(${CE_MARKER})\\s*)?([0-9]{1,4})(?:\\s*(${BCE_MARKER}|${CE_MARKER}))?\\s*-\\s*([0-9]{1,4})(?:\\s*(${BCE_MARKER}|${CE_MARKER}))?$`,
  "i",
);
const ERA_MARKER_RE = regex(
  `[0-9]\\s*(?:${BCE_MARKER}|${CE_MARKER})|(?:${CE_MARKER})\\s*[0-9]`,
  "i",
);
const NEGATIVE_YEAR_RE = /(?:^|\/)-[0-9]/;
const ERA_MARKERS_RE = regex(`${BCE_MARKER}|${CE_MARKER}`, "gi");
const CIRCA_PREFIX_RE = /^(?:~|circa |ca\.? ?|c\. ?|about |around )\s*/i;
const EDTF_CHARS_RE = /^[-0-9T:+Z~?%/\s.]*$/i;
const YEAR_RANGE_RE = regex("^([0-9]{4})-([0-9]{2}|[0-9]{4})$");
const EDTF_DATE_RE = regex(
  "^(-?[0-9]{4})(?:-([0-9]{2})(?:-([0-9]{2}))?)?([~?%])?$",
);

function toEDTFYear(year: string, marker: string | undefined): string {
  return (
    (marker && BCE_MARKER_RE.test(marker) ? "-" : "") + year.padStart(4, "0")
  );
}

function eraToEDTF(value: string): string | false {
  const range = ERA_RANGE_RE.exec(value);
  const single = range ? null : ERA_YEAR_RE.exec(value);
  const match = range ?? single;
  if (!match) return false;
  const [, prefix, beginYear, beginMarkerRaw] = match;
  const endYear = range?.[4];
  const endMarker = range?.[5];
  if (prefix && beginMarkerRaw) return false;
  const beginMarker = prefix || beginMarkerRaw;
  if (!beginMarker && !endMarker) return false;
  if (/^0+$/.test(beginYear) || (endYear && /^0+$/.test(endYear))) return false;
  let edtf = toEDTFYear(beginYear, beginMarker || endMarker);
  if (endYear) edtf += `/${toEDTFYear(endYear, endMarker || beginMarker)}`;
  return edtf;
}

function normalizeDashes(value: string): string {
  return value.replaceAll(/[–—−]/g, "-").replaceAll(/--+/g, "-");
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function hasEraNotation(value: string): boolean {
  return (
    NEGATIVE_YEAR_RE.test(value) ||
    (ERA_MARKER_RE.test(value) &&
      EDTF_CHARS_RE.test(value.replaceAll(ERA_MARKERS_RE, "")))
  );
}

interface EdtfDate {
  year: number;
  month?: number;
  day?: number;
}

function parseEdtfDate(value: string): EdtfDate | false {
  const m = EDTF_DATE_RE.exec(value);
  if (!m) return false;
  const date: EdtfDate = { year: Number.parseInt(m[1], 10) };
  if (m[2]) {
    const month = Number.parseInt(m[2], 10);
    if (month < 1 || month > 12) return false;
    date.month = month - 1;
    if (m[3]) {
      const day = Number.parseInt(m[3], 10);
      if (day < 1 || day > daysInMonth(date.year, month)) return false;
      date.day = day;
    }
  }
  return date;
}

function parseEdtfBegin(input: string): EdtfDate | false {
  let value = normalizeDashes(input.trim());
  const circa = CIRCA_PREFIX_RE.test(value);
  if (circa) value = value.replace(CIRCA_PREFIX_RE, "");
  const era = eraToEDTF(value);
  if (era !== false && era !== "") value = era;
  if (!/^[-0-9]\S*$/.test(value)) return false;
  value = value.replaceAll(
    regex("(^|/)-([0-9]{1,3})(?=[-~?%/]|$)", "g"),
    (_, pre: string, year: string) => `${pre}-${year.padStart(4, "0")}`,
  );
  const range = YEAR_RANGE_RE.exec(value);
  if (range) {
    const begin = Number.parseInt(range[1], 10);
    let end = Number.parseInt(range[2], 10);
    if (range[2].length === 2) {
      end = end > 12 ? Math.floor(begin / 100) * 100 + end : 0;
    }
    if (end > begin) value = `${range[1]}/${String(end).padStart(4, "0")}`;
  }
  if (circa && !/[~?%]$/.test(value)) value += "~";
  if (!EDTF_SHAPE_RE.test(value)) return false;

  const [beginText = "", endText] = value.split("/");
  const begin = parseEdtfDate(beginText);
  if (begin === false) return false;
  if (endText !== undefined) {
    const end = parseEdtfDate(endText);
    if (end === false) return false;
    const comparable = (date: EdtfDate) =>
      date.year * 10000 +
      (date.month !== undefined ? (date.month + 1) * 100 : 0) +
      (date.day ?? 0);
    if (comparable(end) <= comparable(begin)) return false;
  }
  return begin;
}

/** The multipart form that Zotero 11 stores for the text of a date field. */
export function strToMultipart(
  value: string,
  { currentYear }: { currentYear: number },
): string {
  if (!value) return "";
  let parts: DateParts;
  const edtf = parseEdtfBegin(value);
  if (edtf !== false) parts = edtf;
  else if (
    hasEraNotation(normalizeDashes(value.trim()).replace(CIRCA_PREFIX_RE, ""))
  )
    parts = {};
  else parts = strToDate(value, currentYear);

  let year = parts.year === undefined ? "" : `${parts.year}`;
  if (!/^[0-9]{1,4}$/.test(year)) year = "";
  const month = parts.month === undefined ? "" : `${parts.month + 1}`;
  const day = parts.day !== undefined && parts.day !== 0 ? `${parts.day}` : "";
  return `${year ? year.padStart(4, "0") : "0000"}-${month.padStart(2, "0")}-${day.padStart(2, "0")} ${value}`;
}
