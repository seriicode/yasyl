const CONTAINER_CBM = {
  "20ft": 33.2,
  "40ft": 67.7,
  "40hc": 76.4,
  reefer: 67.7,
};

const TRUCK_ORIGIN_COUNTRY = {
  asia: "Kazakhstan",
  china: "China",
  turkmenistan: "Turkmenistan",
};

function text(value) {
  return String(value || "").trim();
}

function toKg(weight, unit) {
  const n = Math.max(0, parseFloat(weight) || 0);
  const u = String(unit || "kg").toLowerCase();
  if (u === "lbs" || u === "lb") return Number((n * 0.453592).toFixed(3));
  return n;
}

function toCm(value, unit) {
  const n = Math.max(0, parseFloat(value) || 0);
  const u = String(unit || "cm").toLowerCase();
  if (u === "inch" || u === "in") return n * 2.54;
  return n;
}

function volumeCbmFromDims(form) {
  const length = toCm(form.length, form.dimensionUnit);
  const width = toCm(form.width, form.dimensionUnit);
  const height = toCm(form.height, form.dimensionUnit);
  if (!length || !width || !height) return undefined;
  return Number(((length * width * height) / 1_000_000).toFixed(6));
}

function optionalNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function compact(body) {
  return Object.fromEntries(
    Object.entries(body).filter(([, value]) => value !== undefined && value !== null && value !== ""),
  );
}

export function buildQuoteRequest(mode, cargoService, form = {}) {
  const declaredValue = optionalNumber(form.declaredValue);

  if (mode === "TRUCK") {
    const originCountry = TRUCK_ORIGIN_COUNTRY[form.country] || text(form.country) || text(form.fromCountry);
    const volumeCbm = volumeCbmFromDims(form);
    return compact({
      originCountry,
      originCity: text(form.fromLocation) || text(form.originCity),
      originAddress: text(form.fromStorage) || text(form.fromWarehouse),
      destCountry: text(form.destCountry) || text(form.destinationCountry),
      destCity: text(form.destCity),
      destAddress: text(form.receiverInfo) || text(form.shipperInfo),
      mode: "TRUCK",
      weightKg: toKg(form.weight, form.weightUnit),
      volumeCbm: cargoService === "ftl" ? volumeCbm : volumeCbm,
      quantity: 1,
      declaredValue,
      currency: "USD",
    });
  }

  if (mode === "SEA") {
    const volumeFromDims = volumeCbmFromDims(form);
    const volumeCbm = cargoService === "fcl"
      ? CONTAINER_CBM[form.containerType] || volumeFromDims
      : volumeFromDims;
    return compact({
      originCountry: text(form.fromCountry),
      originCity: text(form.originCity),
      originAddress: text(form.zipCode),
      destCountry: text(form.destinationCountry),
      destCity: text(form.destCity),
      mode: "SEA",
      weightKg: toKg(form.weight, form.weightUnit),
      volumeCbm,
      quantity: cargoService === "lcl" ? Math.max(1, parseInt(form.totalUnits, 10) || 1) : 1,
      declaredValue,
      currency: "USD",
    });
  }

  return compact({
    originCountry: text(form.fromCountry),
    originCity: text(form.originCity),
    originAddress: text(form.zipCode),
    destCountry: text(form.destinationCountry),
    destCity: text(form.destCity),
    mode: "AIR",
    weightKg: toKg(form.weight, form.weightUnit),
    volumeCbm: volumeCbmFromDims(form),
    quantity: 1,
    declaredValue,
    currency: "USD",
  });
}
