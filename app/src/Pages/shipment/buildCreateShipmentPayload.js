import { CARRIERS } from "./constants";

const COUNTRY_LABELS = {
  unitedStates: "United States",
  china: "China",
  uae: "United Arab Emirates",
  germany: "Germany",
  turkey: "Turkey",
  thailand: "Thailand",
};

function text(value) {
  return String(value || "").trim();
}

function formatAddress(loc) {
  if (!loc || typeof loc !== "object") return "";
  const country = COUNTRY_LABELS[loc.country] || text(loc.country);
  return [loc.address, loc.city, loc.state, loc.zip, country].filter(Boolean).join(", ");
}

function contactName(contact) {
  if (!contact) return "";
  return [contact.company || contact.firstName, contact.lastName].filter(Boolean).join(" ").trim();
}

function shipmentType(form) {
  const transport = text(form.transport).toLowerCase();
  const speed = text(form.speedId).toLowerCase();
  if (transport.includes("air") || speed.startsWith("air")) return "AIR";
  if (transport.includes("sea") || speed.startsWith("sea")) return "SEA";
  return "TRUCK";
}

function parcelWeightKg(form) {
  const fromSize = parseFloat(String(form.parcelSize || "").replace(/[^\d.]/g, ""));
  if (Number.isFinite(fromSize) && fromSize > 0) return fromSize;
  return 0;
}

function shippingCost(form) {
  const carrier = CARRIERS.find((item) => item.id === form.carrierId);
  const speedPrice = Number(form.speedPrice);
  if (carrier && Number.isFinite(carrier.price)) return carrier.price;
  if (Number.isFinite(speedPrice) && speedPrice > 0) return speedPrice;
  return undefined;
}

export function unwrapShipment(res) {
  const data = res?.data && typeof res.data === "object" && !Array.isArray(res.data)
    ? (res.data.data && typeof res.data.data === "object" && !Array.isArray(res.data.data)
      ? res.data.data
      : res.data)
    : res;
  return {
    id: data?.id || res?.id || null,
    trackingNumber: data?.trackingNumber || res?.trackingNumber || "",
  };
}

export function buildCreateShipmentPayload(form) {
  const payload = {
    type: shipmentType(form),
    senderName: contactName(form.sender),
    senderEmail: text(form.sender?.email),
    recipientName: contactName(form.recipient),
    recipientEmail: text(form.recipient?.email),
    description: text(form.cargo),
    weight: parcelWeightKg(form),
    dimensions: [form.length, form.width, form.height].filter(Boolean).join("x"),
    quantity: 1,
    originAddress: formatAddress(form.from),
    destinationAddress: formatAddress(form.where),
    currency: "USD",
    notes: [form.obtain, form.speedId, form.carrierId].filter(Boolean).join(" · "),
  };

  const cost = shippingCost(form);
  if (cost != null) payload.shippingCost = cost;

  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== null && value !== ""),
  );
}
