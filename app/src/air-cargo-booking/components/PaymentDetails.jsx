import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LuCheck, LuChevronLeft } from "react-icons/lu";
import { api } from "../../utils/api";

const inputClass =
  "w-full h-11 sm:h-12 px-4 rounded-xl border border-gray-200 text-sm text-gray-900 outline-none bg-white focus:border-blue-400 transition-colors min-w-0 font-[inherit]";
const labelClass = "text-sm font-medium text-gray-700 mb-1.5 block";

function formatCardNumber(value) {
  return value
    .replace(/\D/g, "")
    .slice(0, 19)
    .replace(/(.{4})/g, "$1 ")
    .trim();
}

function formatExpiry(value) {
  const v = value.replace(/\D/g, "").slice(0, 4);
  if (v.length <= 2) return v;
  return `${v.slice(0, 2)}/${v.slice(2)}`;
}

function money(n) {
  return `$${Number(n || 0).toFixed(2)}`;
}

export default function PaymentDetails({
  details,
  onChange,
  onBack,
  onPay,
  amount,
  createdShipmentId,
}) {
  const { t } = useTranslation("booking");
  const totalDue = Number(amount) || 0;
  const update = (field) => (e) => onChange(field, e.target.value);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [paymentOption, setPaymentOption] = useState(null); // "wallet" only for now
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState(null);

  const loadPaymentContext = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [walletRes, meRes] = await Promise.all([
        api("/wallet/me"),
        api("/auth/me"),
      ]);
      const balance = Number(walletRes?.data?.balance ?? 0);
      setWalletBalance(Number.isFinite(balance) ? balance : 0);
      setIsPhoneVerified(Boolean(meRes?.data?.isPhoneVerified));
      // Prefer wallet when funded enough; otherwise leave unset
      if (Number.isFinite(balance) && balance >= totalDue) {
        setPaymentOption("wallet");
      } else {
        setPaymentOption(null);
      }
    } catch (err) {
      console.error("Failed to load wallet/auth for payment:", err);
      setLoadError(err?.message || "Failed to load payment options. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [totalDue]);

  useEffect(() => {
    loadPaymentContext();
  }, [loadPaymentContext]);

  const hasSufficientBalance = walletBalance >= totalDue;
  const shortfall = Math.max(0, totalDue - walletBalance);

  const handleWalletPay = async () => {
    if (paying || paymentOption !== "wallet" || !hasSufficientBalance) return;
    if (!createdShipmentId) {
      setPayError("Missing shipment. Please go back and try again.");
      return;
    }
    setPaying(true);
    setPayError(null);
    try {
      await api(`/shipments/${createdShipmentId}/pay/wallet`, {
        method: "POST",
      });
      onPay();
    } catch (err) {
      console.log("wallet pay error response:", err);
      const data = err?.data || {};
      const currentBalance = data.currentBalance ?? data.balance;
      const required = data.required ?? data.requiredAmount;
      const apiShortfall = data.shortfall;
      if (
        currentBalance != null ||
        required != null ||
        apiShortfall != null
      ) {
        const parts = [];
        if (currentBalance != null) parts.push(`Balance: ${money(currentBalance)}`);
        if (required != null) parts.push(`Required: ${money(required)}`);
        if (apiShortfall != null) parts.push(`Shortfall: ${money(apiShortfall)}`);
        setPayError(
          `Insufficient wallet balance. ${parts.join(" · ")}`,
        );
      } else {
        setPayError(err?.message || "Payment failed. Please try again.");
      }
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="animate-[fadeIn_0.3s_ease-out] max-w-3xl mx-auto flex flex-col items-center justify-center gap-3 py-16">
        <span
          className="inline-block w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"
          aria-hidden="true"
        />
        <p className="text-sm text-gray-500">Loading payment options…</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="animate-[fadeIn_0.3s_ease-out] max-w-3xl mx-auto">
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 sm:p-6 flex flex-col gap-4 text-center">
          <p className="text-sm text-amber-900">{loadError}</p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full border border-gray-200
                bg-white text-gray-700 text-sm font-semibold cursor-pointer hover:bg-gray-50 transition-colors font-[inherit]"
            >
              <LuChevronLeft className="h-4 w-4" />
              {t("actions.back")}
            </button>
            <button
              type="button"
              onClick={loadPaymentContext}
              className="inline-flex items-center justify-center min-h-[44px] px-8 py-2.5 rounded-full bg-blue-500 text-white text-sm font-bold
                uppercase tracking-wider border-none cursor-pointer hover:bg-blue-600 transition-colors font-[inherit]"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-[fadeIn_0.3s_ease-out]">
      <div className="text-center mb-6 sm:mb-8">
        <p className="text-xs sm:text-sm font-semibold uppercase tracking-widest text-blue-500 mb-2">
          {t("steps.stepOf", { current: 4, total: 5 })}
        </p>
        <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-gray-900 mb-2">
          {t("steps.paymentDetails")}
        </h2>
        <p className="text-2xl sm:text-3xl font-extrabold text-teal-600 mt-3">
          Total Due: {money(totalDue)} USD
        </p>
      </div>

      <div className="max-w-3xl mx-auto flex flex-col gap-4 sm:gap-5">
        {/* OPTION A — YuuSell Wallet */}
        <button
          type="button"
          disabled={!hasSufficientBalance}
          onClick={() => hasSufficientBalance && setPaymentOption("wallet")}
          className={`text-left bg-white border rounded-2xl p-5 shadow-sm flex flex-col gap-3 min-w-0 transition-all duration-200 font-[inherit]
            ${!hasSufficientBalance
              ? "border-gray-100 opacity-60 cursor-not-allowed bg-gray-50"
              : paymentOption === "wallet"
                ? "border-blue-500 ring-4 ring-blue-500/15 bg-blue-50/40 cursor-pointer"
                : "border-gray-100 hover:border-blue-300 cursor-pointer"
            }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <input
                type="radio"
                name="paymentOption"
                checked={paymentOption === "wallet"}
                disabled={!hasSufficientBalance}
                onChange={() => hasSufficientBalance && setPaymentOption("wallet")}
                className="accent-blue-500 w-4 h-4 shrink-0"
                onClick={(e) => e.stopPropagation()}
              />
              <h3 className="text-sm font-bold text-gray-900">YuuSell Wallet</h3>
            </div>
            {hasSufficientBalance ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase tracking-wider shrink-0">
                <LuCheck className="h-3.5 w-3.5" strokeWidth={3} />
                Sufficient balance
              </span>
            ) : (
              <span className="inline-flex px-2.5 py-1 rounded-full bg-orange-50 text-orange-700 text-[10px] font-bold uppercase tracking-wider shrink-0">
                Insufficient
              </span>
            )}
          </div>
          <p className="text-sm text-gray-700 pl-7">
            Balance: {money(walletBalance)} USD
          </p>
          {!hasSufficientBalance && (
            <div className="pl-7 flex flex-col gap-1.5">
              <p className="text-sm text-orange-600">
                Insufficient balance. You need {money(shortfall)} more.
              </p>
              <Link
                to="/profile"
                className="text-sm font-semibold text-blue-500 hover:text-blue-600 underline underline-offset-2 w-fit"
                onClick={(e) => e.stopPropagation()}
              >
                Top-up Wallet
              </Link>
            </div>
          )}
        </button>

        {/* OPTION B — Pay by Card (Stripe) — disabled / coming soon */}
        {/* TODO: wire Stripe.js once VITE_STRIPE_PUBLISHABLE_KEY is available */}
        <div
          className="text-left bg-gray-50 border border-gray-100 rounded-2xl p-5 shadow-sm flex flex-col gap-3 min-w-0 opacity-70 pointer-events-none select-none"
          aria-disabled="true"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <input
                type="radio"
                name="paymentOption"
                checked={false}
                disabled
                className="accent-blue-500 w-4 h-4 shrink-0"
                tabIndex={-1}
              />
              <h3 className="text-sm font-bold text-gray-900">Pay by Card</h3>
            </div>
            <span className="inline-flex px-2.5 py-1 rounded-full bg-gray-200 text-gray-600 text-[10px] font-bold uppercase tracking-wider shrink-0">
              Coming soon
            </span>
          </div>

          {!isPhoneVerified && (
            <p className="text-sm text-orange-600 pl-7">
              A verified phone number is required to pay by card.
            </p>
          )}

          <div className="pl-7 flex flex-col gap-4 mt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              <div className="min-w-0 sm:col-span-2">
                <label htmlFor="cardNumber" className={labelClass}>{t("cardPayment.fields.cardNumber")}</label>
                <input
                  id="cardNumber"
                  type="text"
                  inputMode="numeric"
                  placeholder={t("cardPayment.placeholders.cardNumber")}
                  value={details.cardNumber || ""}
                  onChange={(e) => onChange("cardNumber", formatCardNumber(e.target.value))}
                  className={inputClass}
                  disabled
                  tabIndex={-1}
                />
              </div>
              <div className="min-w-0">
                <label htmlFor="expiry" className={labelClass}>{t("cardPayment.fields.expiry")}</label>
                <input
                  id="expiry"
                  type="text"
                  inputMode="numeric"
                  placeholder={t("cardPayment.placeholders.expiry")}
                  value={details.expiry || ""}
                  onChange={(e) => onChange("expiry", formatExpiry(e.target.value))}
                  className={inputClass}
                  disabled
                  tabIndex={-1}
                />
              </div>
              <div className="min-w-0">
                <label htmlFor="cvc" className={labelClass}>{t("cardPayment.fields.cvc")}</label>
                <input
                  id="cvc"
                  type="text"
                  inputMode="numeric"
                  placeholder={t("cardPayment.placeholders.cvc")}
                  maxLength={4}
                  value={details.cvc || ""}
                  onChange={(e) => onChange("cvc", e.target.value.replace(/\D/g, "").slice(0, 4))}
                  className={inputClass}
                  disabled
                  tabIndex={-1}
                />
              </div>
              <div className="min-w-0 sm:col-span-2">
                <label htmlFor="cardholderName" className={labelClass}>{t("cardPayment.fields.cardholderName")}</label>
                <input
                  id="cardholderName"
                  type="text"
                  placeholder={t("cardPayment.placeholders.cardholderName")}
                  value={details.cardholderName || ""}
                  onChange={update("cardholderName")}
                  className={inputClass}
                  disabled
                  tabIndex={-1}
                />
              </div>
            </div>

            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
              {t("cardPayment.sections.billing")}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              <div className="min-w-0 sm:col-span-2">
                <label htmlFor="billingCountry" className={labelClass}>{t("cardPayment.fields.country")}</label>
                <input id="billingCountry" type="text" placeholder={t("cardPayment.placeholders.country")}
                  value={details.billingCountry || ""} onChange={update("billingCountry")} className={inputClass} disabled tabIndex={-1} />
              </div>
              <div className="min-w-0 sm:col-span-2">
                <label htmlFor="addressLine1" className={labelClass}>{t("cardPayment.fields.addressLine1")}</label>
                <input id="addressLine1" type="text" placeholder={t("cardPayment.placeholders.addressLine1")}
                  value={details.addressLine1 || ""} onChange={update("addressLine1")} className={inputClass} disabled tabIndex={-1} />
              </div>
              <div className="min-w-0 sm:col-span-2">
                <label htmlFor="addressLine2" className={labelClass}>{t("cardPayment.fields.addressLine2")}</label>
                <input id="addressLine2" type="text" placeholder={t("cardPayment.placeholders.addressLine2")}
                  value={details.addressLine2 || ""} onChange={update("addressLine2")} className={inputClass} disabled tabIndex={-1} />
              </div>
              <div className="min-w-0">
                <label htmlFor="city" className={labelClass}>{t("cardPayment.fields.city")}</label>
                <input id="city" type="text" placeholder={t("cardPayment.placeholders.city")}
                  value={details.city || ""} onChange={update("city")} className={inputClass} disabled tabIndex={-1} />
              </div>
              <div className="min-w-0">
                <label htmlFor="province" className={labelClass}>{t("cardPayment.fields.province")}</label>
                <input id="province" type="text" placeholder={t("cardPayment.placeholders.province")}
                  value={details.province || ""} onChange={update("province")} className={inputClass} disabled tabIndex={-1} />
              </div>
              <div className="min-w-0">
                <label htmlFor="postalCode" className={labelClass}>{t("cardPayment.fields.postalCode")}</label>
                <input id="postalCode" type="text" placeholder={t("cardPayment.placeholders.postalCode")}
                  value={details.postalCode || ""} onChange={update("postalCode")} className={inputClass} disabled tabIndex={-1} />
              </div>
            </div>
          </div>
        </div>

        {payError && (
          <div className="bg-red-50 border border-red-200 rounded-2xl px-4 py-3">
            <p className="text-sm text-red-600">{payError}</p>
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 mt-2">
          <button
            type="button"
            onClick={onBack}
            disabled={paying}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full border border-gray-200
              bg-white text-gray-700 text-sm font-semibold cursor-pointer hover:border-gray-300 hover:bg-gray-50 transition-colors font-[inherit]
              disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <LuChevronLeft className="h-4 w-4" />
            {t("actions.back")}
          </button>
          <button
            type="button"
            onClick={handleWalletPay}
            disabled={paying || paymentOption !== "wallet" || !hasSufficientBalance || !createdShipmentId}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-8 sm:px-10 py-3 rounded-full bg-blue-500 text-white text-sm font-bold
              uppercase tracking-wider border-none cursor-pointer hover:bg-blue-600 transition-colors font-[inherit]
              disabled:opacity-50 disabled:cursor-not-allowed sm:ml-auto"
          >
            {paying ? (
              <>
                <span
                  className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
                  aria-hidden="true"
                />
                Processing…
              </>
            ) : (
              `Confirm & Pay ${money(totalDue)}`
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
