// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { deliversElsewhere, districtName, otherWrittenDistrict } from "./order-location.ts";

const area = { code: "KING_FAHD", name: "King Fahd", nameAr: "الملك فهد" };

test("district name follows the page's language, then whichever exists", () => {
  assert.equal(districtName(area, "ar"), "الملك فهد");
  assert.equal(districtName(area, "en"), "King Fahd");
  assert.equal(districtName({ ...area, nameAr: "" }, "ar"), "King Fahd");
  assert.equal(districtName({ ...area, name: "" }, "en"), "الملك فهد");
  assert.equal(districtName(null, "ar"), null);
});

test("the written district is hidden when it's the point's district", () => {
  for (const written of ["الملك فهد", " الملك  فهد ", "الملكفهد", "king fahd", "KINGFAHD", "king_fahd"])
    assert.equal(otherWrittenDistrict(written, { area }), null, written);
});

test("the written district shows when it's another one", () => {
  assert.equal(otherWrittenDistrict(" النرجس ", { area }), "النرجس");
});

test("nothing to match: outside the zones, or an old order without a point", () => {
  assert.equal(otherWrittenDistrict("النرجس", { area: null }), "النرجس");
  assert.equal(otherWrittenDistrict("النرجس", null), "النرجس");
  assert.equal(otherWrittenDistrict("النرجس", undefined), "النرجس");
});

test("nothing written, nothing shown", () => {
  assert.equal(otherWrittenDistrict("", { area }), null);
  assert.equal(otherWrittenDistrict("  ", null), null);
  assert.equal(otherWrittenDistrict(undefined, { area }), null);
});

test("delivery to another address: by the points, else by the written districts", () => {
  const olaya = { lat: 24.6912, lng: 46.6853 };
  const narjis = { lat: 24.83, lng: 46.65 };
  assert.equal(deliversElsewhere({ coordinates: olaya }, { coordinates: { ...olaya } }), false);
  assert.equal(deliversElsewhere({ coordinates: olaya }, { coordinates: narjis }), true);
  // the points decide, whatever is written
  assert.equal(
    deliversElsewhere({ coordinates: olaya, area: "العليا" }, { coordinates: { ...olaya }, area: "النرجس" }),
    false,
  );
  assert.equal(deliversElsewhere({ area: "العليا" }, { area: "النرجس" }), true);
  assert.equal(deliversElsewhere({ area: "Olaya" }, { area: "olaya " }), false);
  assert.equal(deliversElsewhere({ area: "العليا" }, undefined), false);
});
