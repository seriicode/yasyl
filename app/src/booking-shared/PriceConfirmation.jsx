import { useTranslation } from "react-i18next";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import QuoteExpiryUI from "./QuoteExpiryUI";
import { useQuoteCountdown } from "./useQuoteCountdown";
import { formatTransitDays } from "./quotesApi";

function money(n) {
  return `$${Number(n || 0).toFixed(2)}`;
}

function FeeRow({ label, amount }) {
  const value = Number(amount) || 0;
  if (value <= 0) return null;
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900">{money(value)}</span>
    </div>
  );
}

function ServiceQuoteCard({ title, option, selected, onSelect, t }) {
  if (!option || !(Number(option.total) > 0)) return null;
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`text-left bg-white border rounded-2xl p-5 shadow-sm flex flex-col gap-3 min-w-0 cursor-pointer transition-all duration-200 font-[inherit]
        ${selected
          ? "border-blue-500 ring-4 ring-blue-500/15 bg-blue-50/40"
          : "border-gray-100 hover:border-blue-300"
        }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-gray-900">{title}</h3>
        {selected && (
          <span className="inline-flex px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold uppercase tracking-wider">
            {t("quote.selected", { defaultValue: "Selected" })}
          </span>
        )}
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-gray-500">
          {t("quote.deliveryTime", { defaultValue: "Delivery time" })}
        </span>
        <span className="text-sm font-bold text-blue-500 text-right">
          {formatTransitDays(option.transitDays)}
        </span>
      </div>
      <div className="h-px bg-gray-100" />
      <div className="flex flex-col gap-2">
        <FeeRow label={t("quote.originPickup", { defaultValue: "Origin Pickup" })} amount={option.pickup} />
        <FeeRow label={t("quote.freight", { defaultValue: "YuuSell Freight" })} amount={option.freight} />
        <FeeRow label={t("quote.destinationDelivery", { defaultValue: "Destination Delivery" })} amount={option.delivery} />
        <FeeRow label={t("quote.fuel", { defaultValue: "Fuel Surcharge" })} amount={option.fuel} />
        <FeeRow label={t("quote.insurance", { defaultValue: "Insurance" })} amount={option.insurance} />
        <FeeRow label={t("quote.customs", { defaultValue: "Customs" })} amount={option.customs} />
        <FeeRow label={t("quote.commission", { defaultValue: "Commission" })} amount={option.commission} />
        <div className="h-px bg-gray-100" />
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-gray-900">{t("quote.total", { defaultValue: "Total" })}</span>
          <span className="text-lg font-bold text-teal-500">{money(option.total)}</span>
        </div>
      </div>
    </button>
  );
}

export default function PriceConfirmation({
  routeLabel,
  quote,
  quoteService,
  onSelectQuoteService,
  termsAccepted,
  onTermsChange,
  onBack,
  onCancel,
  onContinue,
  onRecalculate,
  accepting,
  acceptError,
  quoteLoading,
}) {
  const { t } = useTranslation("booking");
  const { isExpired } = useQuoteCountdown(quote?.expiresAt);
  const selected = quote?.[quoteService] || quote?.economy;
  const hasAnyTotal = (quote?.economy?.total || 0) > 0 || (quote?.express?.total || 0) > 0;

  if (!quote || !hasAnyTotal) {
    return (
      <div className="animate-[fadeIn_0.3s_ease-out] max-w-3xl mx-auto">
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
          <p className="text-sm text-amber-900">
            {t("quote.noQuote", { defaultValue: "No price quote found. Please go back and complete the shipment details first." })}
          </p>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center justify-center gap-2 self-start min-h-[44px] px-6 py-2.5 rounded-full border border-amber-300
              bg-white text-amber-900 text-sm font-semibold cursor-pointer hover:bg-amber-100 transition-colors font-[inherit]"
          >
            <LuChevronLeft className="h-4 w-4" />
            {t("quote.back", { defaultValue: "← Back" })}
          </button>
        </div>
      </div>
    );
  }

  const selectedTitle = quoteService === "express"
    ? t("quote.express", { defaultValue: "Express" })
    : t("quote.economy", { defaultValue: "Economy" });

  return (
    <div className="animate-[fadeIn_0.3s_ease-out] max-w-4xl mx-auto flex flex-col gap-5 sm:gap-6">
      <div className="bg-teal-50 border border-teal-100 rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col gap-1.5">
        <p className="text-sm font-semibold text-teal-800 text-center sm:text-left">
          {routeLabel}
        </p>
        <QuoteExpiryUI expiresAt={quote.expiresAt} onRecalculate={onRecalculate} />
      </div>

      <div className="text-center">
        <p className="text-xs sm:text-sm font-semibold uppercase tracking-widest text-blue-500 mb-2">
          {t("steps.stepOf", { current: 2, total: 5 })}
        </p>
        <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-gray-900 mb-2">
          {t("steps.priceConfirmation")}
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ServiceQuoteCard
          title={t("quote.economy", { defaultValue: "Economy" })}
          option={quote.economy}
          selected={quoteService === "economy"}
          onSelect={() => onSelectQuoteService("economy")}
          t={t}
        />
        <ServiceQuoteCard
          title={t("quote.express", { defaultValue: "Express" })}
          option={quote.express}
          selected={quoteService === "express"}
          onSelect={() => onSelectQuoteService("express")}
          t={t}
        />
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm flex flex-col gap-3 min-w-0">
        <h3 className="text-sm font-bold text-gray-900">
          {t("quote.breakdown", { service: selectedTitle, defaultValue: `${selectedTitle} breakdown` })}
        </h3>
        <div className="flex flex-col gap-2">
          <FeeRow label={t("quote.originPickup", { defaultValue: "Origin Pickup" })} amount={selected?.pickup} />
          <FeeRow label={t("quote.freight", { defaultValue: "YuuSell Freight" })} amount={selected?.freight} />
          <FeeRow label={t("quote.destinationDelivery", { defaultValue: "Destination Delivery" })} amount={selected?.delivery} />
          <FeeRow label={t("quote.fuel", { defaultValue: "Fuel Surcharge" })} amount={selected?.fuel} />
          <FeeRow label={t("quote.insurance", { defaultValue: "Insurance" })} amount={selected?.insurance} />
          <FeeRow label={t("quote.customs", { defaultValue: "Customs" })} amount={selected?.customs} />
          <FeeRow label={t("quote.commission", { defaultValue: "Commission" })} amount={selected?.commission} />
          <div className="h-px bg-gray-100" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-gray-900">{t("quote.totalDue", { defaultValue: "Total Due" })}</span>
            <span className="text-lg font-bold text-teal-500">{money(selected?.total)}</span>
          </div>
        </div>
      </div>

      {acceptError && (
        <p className="text-sm text-red-500 text-center">{acceptError}</p>
      )}

      <label className={`flex items-start gap-3 select-none ${isExpired || accepting ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}>
        <input
          type="checkbox"
          checked={!!termsAccepted}
          disabled={isExpired || accepting}
          onChange={(e) => onTermsChange(e.target.checked)}
          className="mt-0.5 accent-blue-500 w-4 h-4 shrink-0 disabled:cursor-not-allowed"
        />
        <span className="text-sm text-gray-700">
          {t("quote.terms", { defaultValue: "I agree to YuuSell Terms & Conditions" })}
        </span>
      </label>

      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full border border-gray-200
              bg-white text-gray-700 text-sm font-semibold cursor-pointer hover:border-gray-300 hover:bg-gray-50 transition-colors font-[inherit]"
          >
            <LuChevronLeft className="h-4 w-4" />
            {t("quote.back", { defaultValue: "← Back" })}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-full border border-gray-200
              bg-white text-gray-500 text-sm font-semibold cursor-pointer hover:border-gray-300 hover:bg-gray-50 transition-colors font-[inherit]"
          >
            {t("quote.cancel", { defaultValue: "Cancel Request" })}
          </button>
        </div>
        <button
          type="button"
          onClick={onContinue}
          disabled={!termsAccepted || isExpired || accepting || quoteLoading || !quote.quoteId}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 sm:px-8 py-3 rounded-full bg-blue-500 text-white text-sm font-bold
            uppercase tracking-wider border-none cursor-pointer hover:bg-blue-600 transition-colors font-[inherit]
            disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {accepting
            ? t("quote.accepting", { defaultValue: "Accepting…" })
            : t("quote.accept", { defaultValue: "Accept & Continue to Payment" })}
          <LuChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
