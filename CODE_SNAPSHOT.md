# Shipment-creation code snapshot

Source root for these flows: `app/` (paths below are relative to the workspace root `logo/`, or equivalently under `app/` as `src/...`).

*Last refreshed from live source — booking wizards POST `/shipments`, then optionally POST `/shipments/:id/documents` when a file is attached; air/sea/truck collect `recipientName` / `recipientEmail`; `ShipmentDetails` at `/shipments/:id`.*

---

## 1. Directory structure

### `app/src/air-cargo-booking/`

```
app/src/air-cargo-booking/page.jsx
app/src/air-cargo-booking/components/EconomyForm.jsx
app/src/air-cargo-booking/components/ExpressForm.jsx
app/src/air-cargo-booking/components/PaymentDetails.jsx
app/src/air-cargo-booking/components/PaymentMethod.jsx
app/src/air-cargo-booking/components/PriceCalculator.jsx
app/src/air-cargo-booking/components/ProgressIndicator.jsx
app/src/air-cargo-booking/components/ServiceSelector.jsx
app/src/air-cargo-booking/components/ShipmentSuccess.jsx
app/src/air-cargo-booking/data/economyPricing.js
app/src/air-cargo-booking/data/expressPricing.js
app/src/air-cargo-booking/data/paymentMethods.js
app/src/air-cargo-booking/utils/calculateEconomyPrice.js
app/src/air-cargo-booking/utils/calculateExpressPrice.js
app/src/air-cargo-booking/utils/getBreakdown.js
```

### `app/src/sea-cargo-booking/`

```
app/src/sea-cargo-booking/page.jsx
app/src/sea-cargo-booking/components/CardPaymentStep.jsx
app/src/sea-cargo-booking/components/FCLForm.jsx
app/src/sea-cargo-booking/components/LCLForm.jsx
app/src/sea-cargo-booking/components/PaymentMethodStep.jsx
app/src/sea-cargo-booking/components/PriceSummary.jsx
app/src/sea-cargo-booking/components/ProgressIndicator.jsx
app/src/sea-cargo-booking/components/ServiceSelector.jsx
app/src/sea-cargo-booking/components/StepWrapper.jsx
app/src/sea-cargo-booking/components/SuccessStep.jsx
app/src/sea-cargo-booking/data/commodityTypes.js
app/src/sea-cargo-booking/data/containerTypes.js
app/src/sea-cargo-booking/data/deliveryTypes.js
app/src/sea-cargo-booking/data/fclPricing.js
app/src/sea-cargo-booking/data/lclPricing.js
app/src/sea-cargo-booking/data/paymentMethods.js
app/src/sea-cargo-booking/utils/calculateFCLPrice.js
app/src/sea-cargo-booking/utils/calculateLCLPrice.js
app/src/sea-cargo-booking/utils/getBreakdown.js
app/src/sea-cargo-booking/utils/validation.js
```

### `app/src/truck-cargo-booking/`

```
app/src/truck-cargo-booking/page.jsx
app/src/truck-cargo-booking/components/CardPaymentStep.jsx
app/src/truck-cargo-booking/components/FTLForm.jsx
app/src/truck-cargo-booking/components/LTLForm.jsx
app/src/truck-cargo-booking/components/PaymentMethodStep.jsx
app/src/truck-cargo-booking/components/PriceCalculator.jsx
app/src/truck-cargo-booking/components/ServiceTabs.jsx
app/src/truck-cargo-booking/components/StepIndicator.jsx
app/src/truck-cargo-booking/components/SuccessStep.jsx
app/src/truck-cargo-booking/data/shippingOptions.js
app/src/truck-cargo-booking/utils/calculateFTLPrice.js
app/src/truck-cargo-booking/utils/calculateLTLPrice.js
app/src/truck-cargo-booking/utils/getBreakdown.js
```

### `app/src/Pages/shipment/`

```
app/src/Pages/shipment/Calculate.jsx
app/src/Pages/shipment/CreateShipment.jsx
app/src/Pages/shipment/ShipmentDetails.jsx
app/src/Pages/shipment/constants.js
app/src/Pages/shipment/index.js
app/src/Pages/shipment/components/ShipmentModal.jsx
app/src/Pages/shipment/components/ShipmentStepper.jsx
app/src/Pages/shipment/components/modals.jsx
app/src/Pages/shipment/components/shared.jsx
app/src/Pages/shipment/steps/StepContacts.jsx
app/src/Pages/shipment/steps/StepDelivery.jsx
app/src/Pages/shipment/steps/StepParcelDetails.jsx
app/src/Pages/shipment/steps/StepPayment.jsx
app/src/Pages/shipment/steps/StepSuccess.jsx
```

---

## 2. Form fields per shipment flow

State ownership: booking pages keep `formData` / `paymentDetails` / `paymentMethodId` / `apiTrackingNumber` / `attachedFile` (or CreateShipment’s single `form` object). Required = blocks Next/Continue/Pay via validation (`isValid` / `validateLCL` / `validateFCL` / `validateCard` / `validateStep` / `disabled={!selected}`).

### Air Economy (`service === "economy"`) — `EconomyForm.jsx` + payment steps + file input on `page.jsx`

| Field (state key) | Required | Where stored |
|---|---|---|
| `fromCountry` | yes | `formData` |
| `zipCode` | yes | `formData` |
| `destinationCountry` | yes | `formData` |
| `weight` | yes | `formData` |
| `length` | yes | `formData` |
| `width` | yes | `formData` |
| `height` | yes | `formData` |
| `recipientName` | yes | `formData` |
| `recipientEmail` | yes | `formData` |
| `declaredValue` | no | `formData` |
| `specialInstructions` | no | `formData` |
| `attachedFile` | no (optional `<input type="file">` on step 1) | page state |
| `paymentMethodId` | yes (continue disabled until selected) | page state |
| `cardNumber` | yes (≥13 digits) | `paymentDetails` |
| `expiry` | yes | `paymentDetails` |
| `cvc` | yes | `paymentDetails` |
| `cardholderName` | yes | `paymentDetails` |
| `billingCountry` | yes | `paymentDetails` |
| `addressLine1` | yes | `paymentDetails` |
| `addressLine2` | no | `paymentDetails` |
| `city` | yes | `paymentDetails` |
| `province` | no | `paymentDetails` |
| `postalCode` | yes | `paymentDetails` |
| `vat` | no | `paymentDetails` |
| `savePayment` | no (checkbox) | `paymentDetails` |

### Air Express (`service === "express"`) — `ExpressForm.jsx` + payment steps

Same fields and required rules as Air Economy (identical `isValid`, payment validation, and optional `attachedFile`).

### Sea LCL (`service === "lcl"`) — `LCLForm.jsx` + payment steps + file input on `page.jsx`

| Field (state key) | Required | Where stored |
|---|---|---|
| `fromCountry` | yes | `formData` |
| `zipCode` | yes | `formData` |
| `destinationCountry` | yes | `formData` |
| `dateOfShipment` | yes | `formData` |
| `totalUnits` | yes | `formData` |
| `weight` | yes | `formData` |
| `weightUnit` | default `"kg"` (not in required list) | `formData` |
| `commodityType` | yes | `formData` |
| `deliveryType` | yes | `formData` |
| `recipientName` | yes | `formData` |
| `recipientEmail` | yes | `formData` |
| `commodityDescription` | no | `formData` |
| `declaredValue` | no | `formData` |
| `insuranceFee` | n/a (read-only computed display) | derived from breakdown |
| `attachedFile` | no | page state |
| `paymentMethodId` | yes | page state |
| `cardNumber` | yes (≥13 digits) | `paymentDetails` |
| `expiry` | yes | `paymentDetails` |
| `cvc` | yes | `paymentDetails` |
| `cardholderName` | yes | `paymentDetails` |
| `fullName` | yes | `paymentDetails` |
| `addressLine1` | yes | `paymentDetails` |
| `addressLine2` | no | `paymentDetails` |
| `city` | yes | `paymentDetails` |
| `province` | no | `paymentDetails` |
| `postalCode` | yes | `paymentDetails` |
| `businessName` | no | `paymentDetails` |
| `vatCountry` | no | `paymentDetails` |
| `vatNumber` | no | `paymentDetails` |
| `savePayment` | no | `paymentDetails` |

### Sea FCL (`service === "fcl"`) — `FCLForm.jsx` + payment steps

| Field (state key) | Required | Where stored |
|---|---|---|
| `fromCountry` | yes | `formData` |
| `zipCode` | yes | `formData` |
| `destinationCountry` | yes | `formData` |
| `dateOfShipment` | yes | `formData` |
| `weight` | yes | `formData` |
| `weightUnit` | default `"kg"` | `formData` |
| `containerType` | yes | `formData` |
| `hsCode` | yes | `formData` |
| `deliveryType` | yes | `formData` |
| `recipientName` | yes | `formData` |
| `recipientEmail` | yes | `formData` |
| `commodityDescription` | no | `formData` |
| `declaredValue` | no | `formData` |
| `insuranceFee` | n/a (read-only) | derived |
| `attachedFile` | no | page state |
| Payment fields | same as Sea LCL card step | `paymentMethodId` + `paymentDetails` |

### Truck LTL (`service === "ltl"`) — `LTLForm.jsx` + payment steps + file input on `page.jsx`

| Field (state key) | Required | Where stored |
|---|---|---|
| `country` | yes | `formData` |
| `fromLocation` | yes | `formData` |
| `fromStorage` | no | `formData` |
| `receiverInfo` | yes | `formData` |
| `dimensionUnit` | default `"cm"` (not in required list) | `formData` |
| `weight` | yes | `formData` |
| `length` | yes | `formData` |
| `width` | yes | `formData` |
| `height` | yes | `formData` |
| `hsCode` | yes | `formData` |
| `category` | yes | `formData` |
| `recipientName` | yes | `formData` |
| `recipientEmail` | yes | `formData` |
| `commodityDescription` | no | `formData` |
| `declaredValue` | no | `formData` |
| `insuranceFee` | n/a (read-only) | derived |
| `attachedFile` | no | page state |
| `paymentMethodId` | yes | page state |
| `cardNumber` | yes (≥13 digits) | `paymentDetails` |
| `expiry` | yes | `paymentDetails` |
| `cvc` | yes | `paymentDetails` |
| `cardholderName` | yes | `paymentDetails` |
| `addressLine1` | yes | `paymentDetails` |
| `addressLine2` | no | `paymentDetails` |
| `city` | yes | `paymentDetails` |
| `province` | no | `paymentDetails` |
| `postalCode` | yes | `paymentDetails` |
| `businessName` | no | `paymentDetails` |
| `vatCountry` | no | `paymentDetails` |
| `vatNumber` | no | `paymentDetails` |
| `savePayment` | no | `paymentDetails` |

### Truck FTL (`service === "ftl"`) — `FTLForm.jsx` + payment steps

| Field (state key) | Required | Where stored |
|---|---|---|
| `country` | yes | `formData` |
| `fromLocation` | yes | `formData` |
| `fromWarehouse` | no | `formData` |
| `shipperInfo` | yes | `formData` |
| `dateOfShipment` | yes | `formData` |
| `weight` | yes | `formData` |
| `weightUnit` | default `"kg"` | `formData` |
| `hsCode` | yes | `formData` |
| `category` | yes | `formData` |
| `receiverInfo` | yes | `formData` |
| `deliveryType` | yes | `formData` |
| `recipientName` | yes | `formData` |
| `recipientEmail` | yes | `formData` |
| `commodityDescription` | no | `formData` |
| `declaredValue` | no | `formData` |
| `insuranceFee` | n/a (read-only) | derived |
| `attachedFile` | no | page state |
| Payment fields | same as Truck LTL card step | `paymentMethodId` + `paymentDetails` |

### CreateShipment (`CreateShipment.jsx`) — multi-step `form` object

**Step 1 — parcel (`StepParcelDetails` + modals)**

| Field | Required (step validation) | Notes |
|---|---|---|
| `from` | yes | object: `{ country, address, city, state, zip }` — country required inside modal |
| `where` | yes | same shape as `from` |
| `transport` | yes | string option id |
| `obtain` | yes | string option id |
| `parcelSize` | no (defaults to `PARCEL_SIZES[0].id`) | |
| `height` | no | |
| `length` | no | |
| `width` | no | |
| `cargo` | yes (trimmed non-empty) | |

**Step 2 — contacts (`StepContacts` + contact modal)**

| Field | Required | Nested contact keys |
|---|---|---|
| `sender` | yes (object must be set) | `company`, `lastName` (at least one name), `email`, `phone` (required in modal), `address`, `city`, `state`, `zip`; save also sets `firstName` from `company` |
| `recipient` | yes | same shape as `sender` |

**Step 3 — delivery (`StepDelivery`)** — no `validateStep` checks

| Field | Required | Notes |
|---|---|---|
| `speedId` | no (default `"sea-econom"`) | |
| `carrierId` | no (default `"fedex"`) | |
| `deliveryDate` | display-only default `"10.07.2025"` (not editable in UI) | |
| `shipmentDate` | no (default `"2025-07-07"`) | |

**Step 4 — payment (`StepPayment`)** — no `validateStep` checks; not sent in POST body

| Field | Required | Notes |
|---|---|---|
| `paymentType` | no (default `"card"`) | `"card"` \| `"recipient"` |
| `cardNumber` | no | |
| `cardExpiry` | no | |
| `cardCvc` | no | |
| `cardName` | no | |
| `billingName` | no | |
| `billingLine1` | no | |
| `billingLine2` | no | |
| `billingCity` | no | |
| `billingProvince` | no | |
| `billingZip` | no | |
| `useShippingAddress` | no (default `true`) | |

### Calculate page (`Calculate.jsx`) — estimate only, not a booking submit

| Field | Required to calculate |
|---|---|
| `fromData` | yes |
| `whereData` | yes |
| `transport` | no |
| `obtain` | no |
| `parcelSize` | no |
| `height` / `length` / `width` | no |
| `cargo` | no |

### ShipmentDetails (`ShipmentDetails.jsx`) — read-only detail view

No form inputs. Loads one shipment by route param `id` and displays API fields (`trackingNumber`, `status`, `type`, `recipientName`, `recipientEmail`, addresses, weight, dimensions, quantity, declaredValue, shippingCost, currency, createdAt, description, notes).

---

## 3. API calls

### `app/src/air-cargo-booking/`

**`page.jsx`** — `handleEconomyPay` / `handleExpressPay` (payment step `onPay`):

1. Create shipment:

```javascript
const res = await api("/shipments", {
  method: "POST",
  body: JSON.stringify({ /* flat body; see §5a */ }),
});
```

2. Optional document upload (only if `shipmentId && attachedFile`):

```javascript
const formData = new FormData();
formData.append("file", attachedFile);
formData.append("type", "OTHER");
await api(`/shipments/${shipmentId}/documents`, {
  method: "POST",
  body: formData,
});
```

- Utility: `api` from `app/src/utils/api`
- Endpoints: `POST /shipments`, then optionally `POST /shipments/:id/documents`
- Create failure: logs to console, still advances to success step
- Upload failure: logs; shipment is still considered created; still advances to step 4

### `app/src/sea-cargo-booking/`

**`page.jsx`** — `handleSeaPay`:

1. `POST /shipments` with flat body (`type: "SEA"`)
2. Optional `POST /shipments/${shipmentId}/documents` with `FormData` (`file` + `type: "OTHER"`)

Same error behavior as air (log + still go to step 4).

### `app/src/truck-cargo-booking/`

**`page.jsx`** — `handleTruckPay`:

1. `POST /shipments` with flat body (`type: "TRUCK"`)
2. Optional `POST /shipments/${shipmentId}/documents` with `FormData` (`file` + `type: "OTHER"`)

Same error behavior as air/sea.

### `app/src/Pages/shipment/`

**`CreateShipment.jsx`**:

```javascript
const shipment = await api("/shipments", {
  method: "POST",
  body: JSON.stringify({ /* nested body; see §5b */ }),
});
```

- Endpoint: `/shipments`
- Method: `POST`
- No document upload in this flow

**`ShipmentDetails.jsx`**:

```javascript
api(`/shipments/${id}`)
```

- Endpoint: `/shipments/:id`
- Method: GET (default `api(...)` — no `method` override)

**`Calculate.jsx`**: no `api` / `fetch` / `axios` — price/days use `Math.random` locally.

---

## 4. Success/confirmation logic

### Air cargo — `page.jsx` + `ShipmentSuccess.jsx`

On pay, tracking is taken from the API response when present:

```javascript
const tracking =
  res?.data?.trackingNumber || res?.trackingNumber || null;
if (tracking) setApiTrackingNumber(tracking);
const shipmentId = res?.data?.id || res?.id || null;
// optional document upload using shipmentId + attachedFile
// ...
...(apiTrackingNumber ? { trackingNumber: apiTrackingNumber } : {}),
```

Success UI prefers API value, else local mulberry32 fallback:

```javascript
const { trackingNumber, shipmentNumber } = useMemo(() => {
  const rand = mulberry32((Date.now() ^ hashString(JSON.stringify(booking || {}))) >>> 0);
  const digits = (n) => Array.from({ length: n }, () => Math.floor(rand() * 10)).join("");
  return {
    trackingNumber: booking?.trackingNumber || `YS${digits(12)}`,
    shipmentNumber: `SHP-${digits(6)}`,
  };
}, [booking]);
```

**Source:** API `trackingNumber` when POST succeeds; otherwise locally generated. `shipmentNumber` is always local (`SHP-######`).

### Sea cargo — `page.jsx` + `SuccessStep.jsx`

Same pattern: `apiTrackingNumber` from `res?.data?.trackingNumber || res?.trackingNumber`, passed into `booking`; success screen:

```javascript
trackingNumber: booking?.trackingNumber || `YS${digits(12)}`,
referenceNumber: `SEA-${digits(6)}`,
```

**Source:** API tracking when available; else local. `referenceNumber` always local.

### Truck cargo — `page.jsx` + `SuccessStep.jsx`

Same API → `apiTrackingNumber` → `booking.trackingNumber` pattern; success screen:

```javascript
trackingNumber: booking?.trackingNumber || `YU 00 0000 ${digits(4)} ${digits(4)} USS0`,
shipmentNumber: `TRK-${digits(6)}`,
```

**Source:** API tracking when available; else local. `shipmentNumber` always local.

### CreateShipment — `CreateShipment.jsx` + `StepSuccess.jsx`

```javascript
const shipment = await api("/shipments", { method: "POST", body: JSON.stringify({ ... }) });
setTrackingId(shipment.trackingNumber);
setCompleted(true);
setStep(5);
```

Displayed via `<StepSuccess trackingId={trackingId} onCopy={handleCopy} />`.

**Source:** real API response field `shipment.trackingNumber` (no local fallback). On failure, alert and stay on payment step.

### ShipmentDetails — displays server `shipment.trackingNumber` from GET `/shipments/:id`

---

## 5. Current POST body shapes

There are **two different JSON body shapes** for `POST /shipments`, plus an optional multipart document upload.

### 5a. Flat body — Air / Sea / Truck booking wizards

#### Air (economy & express) — `air-cargo-booking/page.jsx`

```javascript
{
  recipientName: formData.recipientName,
  recipientEmail: formData.recipientEmail,
  description: formData.specialInstructions || "",
  weight: Number(formData.weight) || 0,
  dimensions: [formData.length, formData.width, formData.height].filter(Boolean).join("x"),
  quantity: 1,                                    // literal
  originAddress: `${formData.fromCountry}, ${formData.zipCode}`,
  destinationAddress: formData.destinationCountry,
  declaredValue: Number(formData.declaredValue) || 0,
  shippingCost: breakdown.total,
  currency: "USD",                                // literal
  notes: formData.specialInstructions || "",
  type: "AIR",                                    // literal
}
```

#### Sea (LCL & FCL) — `sea-cargo-booking/page.jsx`

```javascript
{
  recipientName: formData.recipientName,
  recipientEmail: formData.recipientEmail,
  description: formData.commodityDescription || "",
  weight: Number(formData.weight) || 0,
  dimensions: "",                                 // literal empty string
  quantity: service === "lcl" ? (Number(formData.totalUnits) || 1) : 1,
  originAddress: `${formData.fromCountry}, ${formData.zipCode}`,
  destinationAddress: formData.destinationCountry,
  declaredValue: Number(formData.declaredValue) || 0,
  shippingCost: breakdown.total,
  currency: "USD",
  notes: formData.commodityDescription || "",
  type: "SEA",
}
```

#### Truck (LTL & FTL) — `truck-cargo-booking/page.jsx`

```javascript
{
  recipientName: formData.recipientName,
  recipientEmail: formData.recipientEmail,
  description: formData.commodityDescription || "",
  weight: Number(formData.weight) || 0,
  dimensions: service === "ltl"
    ? [formData.length, formData.width, formData.height].filter(Boolean).join("x")
    : "",
  quantity: 1,
  originAddress: `${formData.country}, ${formData.fromLocation}`,
  destinationAddress: service === "ltl" ? formData.receiverInfo : formData.shipperInfo,
  declaredValue: Number(formData.declaredValue) || 0,
  shippingCost: breakdown.total,
  currency: "USD",
  notes: formData.commodityDescription || "",
  type: "TRUCK",
}
```

Note (truck FTL): `destinationAddress` is mapped from `formData.shipperInfo` (not `receiverInfo`).

### 5b. Nested body — `CreateShipment.jsx` (still different)

```javascript
{
  sender: {
    name: `${form.sender?.company || ""} ${form.sender?.lastName || ""}`.trim(),
    address: form.sender?.address || "",
    city: form.sender?.city || "",
    country: form.from?.country || "",
    phone: form.sender?.phone,
    email: form.sender?.email,
  },
  recipient: {
    name: `${form.recipient?.company || ""} ${form.recipient?.lastName || ""}`.trim(),
    address: form.recipient?.address || "",
    city: form.recipient?.city || "",
    country: form.where?.country || "",
    phone: form.recipient?.phone,
    email: form.recipient?.email,
  },
  cargo: {
    description: form.cargo,
    weight: 0,                                    // hard-coded literal 0
    dimensions: [form.length, form.width, form.height].filter(Boolean).join("x") || "",
  },
  serviceType: form.transport ? String(form.transport).toUpperCase() : "STANDARD",
}
```

**Not included in CreateShipment POST:** `obtain`, `parcelSize`, contact state/zip, location address/city/state/zip (except country), `speedId`, `carrierId`, dates, payment fields. No document upload.

### 5c. Optional document upload — Air / Sea / Truck only

After a successful create, if `res?.data?.id || res?.id` exists and `attachedFile` is set:

```javascript
// FormData (multipart), not JSON
formData.append("file", attachedFile);   // ← attachedFile (File from <input type="file">)
formData.append("type", "OTHER");        // literal
// POST /shipments/${shipmentId}/documents
```

---

## 6. Routing

Defined in `app/src/App.jsx` (`<Routes>`):

| Path | Component | Directory / module |
|---|---|---|
| `/air-cargo-booking` | `AirCargoBookingPage` | `app/src/air-cargo-booking/page.jsx` |
| `/sea-cargo-booking` | `SeaCargoBookingPage` | `app/src/sea-cargo-booking/page.jsx` |
| `/truck-cargo-booking` | `TruckCargoBookingPage` | `app/src/truck-cargo-booking/page.jsx` |
| `/create-shipment` | `CreateShipmentPage` | `app/src/Pages/shipment/CreateShipment.jsx` |
| `/calculate` | `CalculatePage` | `app/src/Pages/shipment/Calculate.jsx` |
| `/shipments/:id` | `ShipmentDetailsPage` | `app/src/Pages/shipment/ShipmentDetails.jsx` |

Related marketing / entry pages (not booking wizards themselves):

| Path | Component |
|---|---|
| `/air-cargo` | `AirPage` |
| `/sea-cargo` | `SeaPage` |
| `/truck` | `TruckCargoPage` |
| `/truck-cargo` | `TruckCargoPage` |
| `/track` | `TruckParcelPage` (linked from success screens) |
| `/ship-now` | `ShipNowPage` |
| `/profile` | `ProfilePage` (links into `/shipments/:id`) |

Query-param service variants (booking pages):

- Air: `?service=express` → express; otherwise economy
- Sea: `?service=fcl` → FCL; otherwise LCL
- Truck: `?service=ftl` → FTL; otherwise LTL
