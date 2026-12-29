import { expect, it } from "vitest";
import { parseShippingCost } from "./shipping";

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
])("interpreta la tarifa «%s»", (text, expected) => {
  expect(parseShippingCost(text)).toBe(expected);
});
