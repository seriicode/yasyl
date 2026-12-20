import { useTranslation } from "react-i18next";

export default function QuoteRequestStatus({ loading, error, onRetry }) {
  const { t } = useTranslation("booking");
  if (!loading && !error) return null;

  return (
    <div className="max-w-5xl mx-auto mt-4">
      {loading && (
        <p className="text-sm text-gray-500 text-center">
          {t("quote.loading", { defaultValue: "Getting live quote…" })}
        </p>
      )}
      {error && (
        <div className="bg-red-50 border border-red-100 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-sm text-red-600">{error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="self-start sm:self-auto text-sm font-semibold text-red-700 underline underline-offset-2 cursor-pointer bg-transparent border-none font-[inherit]"
            >
              {t("quote.retry", { defaultValue: "Try again" })}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
