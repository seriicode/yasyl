import { api } from "../utils/api";

export const QUOTE_VALIDITY_MS = 30 * 60 * 1000;

export function unwrapApi(res) {
  if (res == null) return res;
  if (typeof res !== "object") return res;
  if ("data" in res && res.data != null && typeof res.data === "object" && !Array.isArray(res.data)) {
    const inner = res.data;
    if ("data" in inner && inner.data != null && typeof inner.data === "object" && !Array.isArray(inner.data)) {
      return inner.data;
    }
    return inner;
  }
  return res;
}

export function formatApiError(err) {
  if (!err) return "Request failed";
  if (typeof err === "string") return err;
  const msg = err.message;
  if (Array.isArray(msg)) return msg.filter(Boolean).join(", ");
  if (typeof msg === "string" && msg.trim()) return msg;
  if (typeof err.error === "string") return err.error;
  return "Request failed";
}

function num(...values) {
  for (const value of values) {
    if (value == null || value === "") continue;
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return 0;
}

function firstString(...values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function findOption(src, kind) {
  if (!src || typeof src !== "object") return null;
  const direct = src[kind] ?? src[kind.toUpperCase()] ?? src[`${kind}Quote`];
  if (direct && typeof direct === "object") return direct;
  const list = src.options || src.quotes || src.services || src.rates;
  if (Array.isArray(list)) {
    return (
      list.find((item) => String(item?.service || item?.type || item?.name || "").toLowerCase() === kind) ||
      null
    );
  }
  return null;
}

function mapOption(src, kind, parent = {}) {
  const nested = findOption(src, kind);
  const bag = nested && typeof nested === "object" ? nested : {};
  const total = num(
    bag.total,
    bag.totalAmount,
    bag.amount,
    bag.price,
    bag[`${kind}Total`],
    src[`${kind}Total`],
    src[`price${kind[0].toUpperCase()}${kind.slice(1)}`],
  );
  const transitDays = num(
    bag.transitDays,
    bag.transit_days,
    bag.days,
    src[`transitDays${kind[0].toUpperCase()}${kind.slice(1)}`],
    src[`${kind}TransitDays`],
  );

  return {
    service: kind,
    total,
    currency: firstString(bag.currency, src.currency, parent.currency) || "USD",
    transitDays,
    pickup: num(bag.originPickup, bag.pickup, bag.baseFee, bag.base, bag.minimumCharge, src.minimumCharge),
    freight: num(bag.freight, bag.yuusellFreight, bag.weightFee, bag.baseFreight),
    delivery: num(bag.destinationDelivery, bag.delivery, bag.destFee, bag.distanceFee),
    fuel: num(bag.fuelSurcharge, bag.fuel, bag.fuelFee, src.fuelSurcharge),
    insurance: num(bag.insuranceFee, bag.insurance, src.insuranceFee),
    customs: num(bag.customsFee, bag.customs, src.customsFee),
    commission: num(bag.commission, src.commission),
  };
}

function parseExpiresAt(src, fallbackStartMs) {
  const raw = firstString(src.expiresAt, src.validUntil, src.expiresOn, src.valid_until, src.expiry);
  if (raw) {
    const ms = Date.parse(raw);
    if (Number.isFinite(ms)) return ms;
  }
  const asNumber = num(src.expiresAt, src.validUntil);
  if (asNumber > 1e12) return asNumber;
  if (asNumber > 1e9 && asNumber < 1e12) return asNumber * 1000;
  return (fallbackStartMs || Date.now()) + QUOTE_VALIDITY_MS;
}

export function normalizeQuote(payload) {
  const src = unwrapApi(payload) || {};
  const fetchedAt = Date.now();
  const economy = mapOption(src, "economy", src);
  const express = mapOption(src, "express", src);

  return {
    quoteId: firstString(src.quoteId, src.id, src.quote_id),
    expiresAt: parseExpiresAt(src, fetchedAt),
    currency: firstString(src.currency, economy.currency, express.currency) || "USD",
    mode: firstString(src.mode, src.shipmentMode),
    originCountry: firstString(src.originCountry),
    originCity: firstString(src.originCity),
    destCountry: firstString(src.destCountry, src.destinationCountry),
    destCity: firstString(src.destCity, src.destinationCity),
    weightKg: num(src.weightKg, src.weight),
    economy,
    express,
    raw: src,
  };
}

export function formatTransitDays(days) {
  const n = Number(days);
  if (!Number.isFinite(n) || n <= 0) return "—";
  return n === 1 ? "1 day" : `${n} days`;
}

export function getQuoteBreakdown(quote, quoteService, paymentFee = 0) {
  const option = quote?.[quoteService] || quote?.economy || quote?.express || null;
  const fee = Number(paymentFee) || 0;
  if (!option) {
    return {
      total: 0,
      subtotal: 0,
      paymentFee: fee,
      baseFee: 0,
      weightFee: 0,
      distanceFee: 0,
      insuranceFee: 0,
      deliveryTime: "—",
      currency: "USD",
    };
  }
  const extraFees = option.fuel + option.insurance + option.customs + option.commission;
  return {
    ...option,
    subtotal: option.total,
    paymentFee: fee,
    total: option.total + fee,
    baseFee: option.pickup,
    weightFee: option.freight,
    distanceFee: option.delivery,
    insuranceFee: extraFees,
    deliveryTime: formatTransitDays(option.transitDays),
    currency: option.currency || quote.currency || "USD",
  };
}

export async function fetchQuote(body) {
  const res = await api("/quotes", {
    method: "POST",
    body: JSON.stringify(body),
  });
  return normalizeQuote(res);
}

export async function acceptQuote(quoteId, service) {
  const id = encodeURIComponent(quoteId);
  const svc = service === "express" ? "express" : "economy";
  return api(`/quotes/${id}/accept?service=${svc}`, { method: "POST" });
}
