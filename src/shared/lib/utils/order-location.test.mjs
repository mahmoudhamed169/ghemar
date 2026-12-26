// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { deliversElsewhere, districtName, otherWrittenDistrict } from "./order-location.ts";

const area = { code: "KING_FAHD", name: "King Fahd", nameAr: "الملك فهد" };
const zone = { code: "NORTH", name: "North Riyadh", nameAr: "شمال الرياض" };

test("district name follows the page's language, then whichever exists", () => {
  const district = { name: "Dhahrat Laban", nameAr: "ظهرة لبن" };
  assert.equal(districtName({ district, area: zone }, "ar"), "ظهرة لبن");
  assert.equal(districtName({ district, area: zone }, "en"), "Dhahrat Laban");
  assert.equal(districtName({ district: { ...district, nameAr: "" }, area: zone }, "ar"), "Dhahrat Laban");
  assert.equal(districtName({ district, area: null }, "ar"), "ظهرة لبن");
  assert.equal(districtName(null, "ar"), null);
});

test("a delivery zone is not shown as a district", () => {
  assert.equal(districtName({ district: null, area: zone }, "ar"), null);
  // a server that doesn't send districts yet
  assert.equal(districtName({ area: zone }, "ar"), "شمال الرياض");
});

test("the written district is compared with the real one, not with the zone", () => {
  const location = { district: { name: "Al Olaya", nameAr: "العليا" }, area: zone };
  assert.equal(otherWrittenDistrict("المهدية", location), "المهدية");
  assert.equal(otherWrittenDistrict("شمال الرياض", location), "شمال الرياض");
  for (const written of ["العليا", "حي العليا", "al olaya"]) assert.equal(otherWrittenDistrict(written, location), null, written);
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
