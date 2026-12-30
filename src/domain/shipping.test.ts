import { expect, it } from "vitest";
import { parseDecimal, parsePesos } from "./shipping";

it.each([
  ["", null],
  ["  ", null],
  ["0", 0],
  ["25000", 25000],
  ["25.000", 25000],
  ["1.250.000", 1250000],
  ["25,5", undefined],
  ["25.5", undefined],
  ["-1", undefined],
  ["gratis", undefined],
  ["99999999", undefined],
])("interpreta los pesos «%s»", (text, expected) => {
  expect(parsePesos(text)).toBe(expected);
});

it.each([
  ["222", 222],
  ["1,5", 1.5],
  ["1.5", 1.5],
  ["-10", -10],
  ["", undefined],
  ["1.000,5", undefined],
  ["diez", undefined],
])("interpreta el número «%s»", (text, expected) => {
  expect(parseDecimal(text)).toBe(expected);
});
