import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ProgressIndicator from "./components/ProgressIndicator";
import ServiceSelector from "./components/ServiceSelector";
import LCLForm from "./components/LCLForm";
import FCLForm from "./components/FCLForm";
import PriceConfirmation from "./components/PriceConfirmation";
import PaymentMethodStep from "./components/PaymentMethodStep";
import CardPaymentStep from "./components/CardPaymentStep";
import SuccessStep from "./components/SuccessStep";
import Footer from "../components/Footer";
import { getPaymentMethod } from "./data/paymentMethods";
import { getPaymentMethodLabel } from "../i18n/paymentMethodLabels";
import { api } from "../utils/api";
import { isAuthenticated } from "../utils/auth";
import { useServerQuote } from "../booking-shared/useServerQuote";
import QuoteRequestStatus from "../booking-shared/QuoteRequestStatus";

function defaultsFor(service) {
  const shared = { weightUnit: "kg", deliveryType: "port-port" };
  if (service === "fcl") return { ...shared, containerType: "20ft" };
  return { ...shared, commodityType: "generalCargo" };
}

export default function SeaCargoBookingPage() {
  const { t } = useTranslation(["seaCargoBooking", "booking"]);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialService = searchParams.get("service") === "fcl" ? "fcl" : "lcl";

  const [service, setService] = useState(initialService);
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState(defaultsFor(initialService));
  const [paymentMethodId, setPaymentMethodId] = useState(null);
  const [paymentDetails, setPaymentDetails] = useState({});
  const [apiTrackingNumber, setApiTrackingNumber] = useState(null);
  const [attachedFile, setAttachedFile] = useState(null);
  const [termsAccepted, setTermsAccepted] = useState(false);

  const selectedMethod = getPaymentMethod(paymentMethodId);
  const paymentFee = selectedMethod ? selectedMethod.fee : 0;
  const quoteFlow = useServerQuote({
    mode: "SEA",
    cargoService: service,
    formData,
    paymentFee,
  });
  const breakdown = quoteFlow.breakdown;

  useEffect(() => {
    if (!isAuthenticated()) {
      const path = `/sea-cargo-booking${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;
      navigate(`/login?redirect=${encodeURIComponent(path)}`, { replace: true });
    }
  }, [navigate, searchParams]);

  const handleFormChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleServiceChange = (next) => {
    setService(next);
    setFormData((prev) => ({ ...defaultsFor(next), ...prev }));
    quoteFlow.resetQuote();
  };

  const handlePaymentDetailChange = (field, value) => {
    setPaymentDetails((prev) => ({ ...prev, [field]: value }));
  };

  const goToStep = (n) => {
    setStep(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRequestQuote = async () => {
    if (quoteFlow.loading) return;
    const ok = await quoteFlow.loadQuote();
    if (ok) goToStep(2);
  };

  const handleAcceptQuote = async () => {
    const ok = await quoteFlow.acceptSelected();
    if (ok) goToStep(3);
  };

  const detailLine =
    service === "fcl"
      ? t("booking.detailLine.fclContainer", {
          ns: "seaCargoBooking",
          label: formData.containerType || t("common.emDash", { ns: "booking" }),
        })
      : t("booking.detailLine.lclUnits", { ns: "seaCargoBooking", count: formData.totalUnits || 0 });

  const booking = {
    serviceType: service,
    serviceLabel: t(`quote.${quoteFlow.quoteService}`, {
      ns: "booking",
      defaultValue: quoteFlow.quoteService === "express" ? "Express" : "Economy",
    }),
    deliveryTime: breakdown.deliveryTime || t("common.notSet", { ns: "booking" }),
    deliveryLabel: t("common.notSet", { ns: "booking" }),
    fromCountry: formData.fromCountry,
    zipCode: formData.zipCode,
    destinationCountry: formData.destinationCountry,
    dateOfShipment: formData.dateOfShipment,
    weight: formData.weight,
    weightUnit: formData.weightUnit,
    declaredValue: formData.declaredValue,
    detailLine,
    paymentMethod: selectedMethod
      ? getPaymentMethodLabel(t, selectedMethod, "name")
      : t("common.notSet", { ns: "booking" }),
    total: breakdown.total,
    ...(apiTrackingNumber ? { trackingNumber: apiTrackingNumber } : {}),
  };

  const handleSeaPay = async () => {
    try {
      const res = await api("/shipments", {
        method: "POST",
        body: JSON.stringify({
          recipientName: formData.recipientName,
          recipientEmail: formData.recipientEmail,
          description: formData.commodityDescription || "",
          weight: Number(formData.weight) || 0,
          dimensions: "",
          quantity: service === "lcl" ? (Number(formData.totalUnits) || 1) : 1,
          originAddress: [formData.fromCountry, formData.originCity, formData.zipCode].filter(Boolean).join(", "),
          destinationAddress: [formData.destinationCountry, formData.destCity].filter(Boolean).join(", "),
          declaredValue: Number(formData.declaredValue) || 0,
          shippingCost: breakdown.subtotal,
          currency: "USD",
          notes: formData.commodityDescription || "",
          type: "SEA",
        }),
      });
      const tracking =
        res?.data?.trackingNumber || res?.trackingNumber || null;
      if (tracking) setApiTrackingNumber(tracking);
      const shipmentId = res?.data?.id || res?.id || null;
      if (shipmentId && attachedFile) {
        try {
          const formDataUpload = new FormData();
          formDataUpload.append("file", attachedFile);
          formDataUpload.append("type", "OTHER");
          await api(`/shipments/${shipmentId}/documents`, {
            method: "POST",
            body: formDataUpload,
          });
        } catch (uploadErr) {
          console.error("Document upload failed (shipment was still created successfully):", uploadErr);
        }
      }
    } catch (err) {
      console.error("Failed to create sea shipment:", err);
    }
    goToStep(5);
  };

  return (
    <>
      <main className="min-w-0 bg-gradient-to-b from-blue-50/60 to-white">
        <section className="page-container min-w-0 pt-5 sm:pt-6">
          <nav aria-label={t("aria.breadcrumb", { ns: "booking" })} className="flex items-center gap-2 text-xs sm:text-sm text-gray-500 mb-5 flex-wrap">
            <Link to="/" className="hover:text-blue-500 transition-colors no-underline text-gray-500">{t("breadcrumb.main", { ns: "booking" })}</Link>
            <span aria-hidden="true">›</span>
            <Link to="/sea-cargo" className="hover:text-blue-500 transition-colors no-underline text-gray-500">{t("breadcrumb.seaCargo", { ns: "seaCargoBooking" })}</Link>
            <span aria-hidden="true">›</span>
            <span className="text-gray-900 font-medium">{t("breadcrumb.booking", { ns: "booking" })}</span>
          </nav>

          <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-gray-900 mb-2 sm:mb-3">
              {t("hero.title", { ns: "seaCargoBooking" })}
            </h1>
            <p className="text-sm sm:text-base text-gray-500">
              {t("hero.subtitle", { ns: "seaCargoBooking" })}
            </p>
          </div>
        </section>

        <section className="page-container min-w-0">
          <div className="max-w-4xl mx-auto mb-8 sm:mb-10 lg:mb-12">
            <ProgressIndicator currentStep={step} />
          </div>
        </section>

        <section className="page-container min-w-0 pb-12 sm:pb-16 lg:pb-20">
          {step === 1 && (
            <>
              <ServiceSelector service={service} onSelect={handleServiceChange} />
              {service === "lcl" ? (
                <LCLForm formData={formData} onChange={handleFormChange} onNext={handleRequestQuote} />
              ) : (
                <FCLForm formData={formData} onChange={handleFormChange} onNext={handleRequestQuote} />
              )}
              <div className="max-w-5xl mx-auto mt-4 min-w-0">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Attach document (optional)
                </label>
                <input
                  type="file"
                  onChange={(e) => setAttachedFile(e.target.files?.[0] || null)}
                  className="w-full h-11 sm:h-12 px-4 rounded-xl border border-gray-200 text-sm text-gray-900 outline-none bg-white focus:border-blue-400 transition-colors min-w-0 font-[inherit]"
                />
              </div>
              <QuoteRequestStatus
                loading={quoteFlow.loading}
                error={quoteFlow.error}
                onRetry={handleRequestQuote}
              />
            </>
          )}

          {step === 2 && (
            <PriceConfirmation
              routeLabel={`${formData.fromCountry || "—"}, ${formData.originCity || formData.zipCode || "—"} → ${formData.destinationCountry || "—"}, ${formData.destCity || "—"} · ${formData.weight || "—"}kg · SEA`}
              quote={quoteFlow.quote}
              quoteService={quoteFlow.quoteService}
              onSelectQuoteService={quoteFlow.setQuoteService}
              termsAccepted={termsAccepted}
              onTermsChange={setTermsAccepted}
              onBack={() => goToStep(1)}
              onCancel={() => navigate("/")}
              onContinue={handleAcceptQuote}
              onRecalculate={handleRequestQuote}
              accepting={quoteFlow.accepting}
              acceptError={quoteFlow.acceptError}
              quoteLoading={quoteFlow.loading}
            />
          )}

          {step === 3 && (
            <PaymentMethodStep
              service={service}
              breakdown={breakdown}
              selected={paymentMethodId}
              onSelect={setPaymentMethodId}
              onBack={() => goToStep(2)}
              onContinue={() => goToStep(4)}
            />
          )}

          {step === 4 && (
            <CardPaymentStep
              details={paymentDetails}
              onChange={handlePaymentDetailChange}
              onBack={() => goToStep(3)}
              onPay={handleSeaPay}
              amount={breakdown.total}
            />
          )}

          {step === 5 && <SuccessStep booking={booking} />}
        </section>
      </main>
      <Footer />
    </>
  );
}
