import { useTranslation } from "react-i18next";
import { useQuoteCountdown } from "./useQuoteCountdown";

/**
 * Quote expiry banner + expired modal for Price Confirmation (Air/Sea/Truck).
 */
export default function QuoteExpiryUI({ expiresAt, onRecalculate }) {
  const { t } = useTranslation("booking");
  const { formatted, isExpired, isUrgent } = useQuoteCountdown(expiresAt);

  if (!expiresAt) return null;

  return (
    <>
      <p
        className={`text-xs sm:text-sm font-semibold text-center sm:text-left ${
          isExpired
            ? "text-orange-600"
            : isUrgent
              ? "text-amber-600"
              : "text-gray-500"
        }`}
        aria-live="polite"
      >
        {isExpired
          ? t("quote.expired", { defaultValue: "Quote expired" })
          : t("quote.expiresIn", { time: formatted, defaultValue: `Quote expires in ${formatted}` })}
      </p>

      {isExpired && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quote-expired-title"
        >
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 sm:p-8 max-w-md w-full flex flex-col gap-4 text-center">
            <h3
              id="quote-expired-title"
              className="text-lg sm:text-xl font-extrabold text-gray-900"
            >
              {t("quote.expiredTitle", { defaultValue: "Your quote has expired. Please recalculate." })}
            </h3>
            <button
              type="button"
              onClick={onRecalculate}
              className="inline-flex items-center justify-center min-h-[44px] px-8 py-3 rounded-full bg-blue-500 text-white text-sm font-bold
                uppercase tracking-wider border-none cursor-pointer hover:bg-blue-600 transition-colors font-[inherit]"
            >
              {t("quote.recalculate", { defaultValue: "Recalculate" })}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
