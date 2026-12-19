import { expect, it } from "vitest";
import { resolveArea } from "../src/area.js";
import { AREA_MASTER_FIXTURE } from "./fixtures.js";

it("resolve romanized forecast areas with macrons", () => {
  expect(resolveArea(AREA_MASTER_FIXTURE, "Tōkyō").officeCode).toBe("130000");
  expect(resolveArea(AREA_MASTER_FIXTURE, "Ōsaka").officeCode).toBe("270000");
});
