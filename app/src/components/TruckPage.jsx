import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FaApple, FaGooglePlay } from "react-icons/fa";
import { LuArrowRight, LuCheck, LuSearch } from "react-icons/lu";
import ServicesGrid from "./ServicesGrid";
import { api } from "../utils/api";

const STATUS_COLORS = {
  blue: { bg: "bg-blue-100", text: "text-blue-600" },
  green: { bg: "bg-green-100", text: "text-green-600" },
  red: { bg: "bg-red-100", text: "text-red-600" },
  gray: { bg: "bg-gray-100", text: "text-gray-600" },
  yellow: { bg: "bg-amber-100", text: "text-amber-600" },
};

const STATUS_TO_COLOR = {
  DRAFT: "gray",
  PENDING: "yellow",
  PROCESSING: "yellow",
  READY_FOR_PICKUP: "blue",
  IN_TRANSIT: "blue",
  DELIVERED: "green",
  RETURNED: "red",
  CANCELLED: "red",
};

export default function TrackPage() {
  const { t } = useTranslation("track");
  const [searchParams] = useSearchParams();
  const [input, setInput] = useState("");
  const [result, setResult] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [timeline, setTimeline] = useState(null);
  const [eta, setEta] = useState(null);
  const urlQuery = (searchParams.get("q") || "").trim();

  const mockResults = useMemo(
    () => ({
      YUU123456: {
        status: t("status.inTransit"),
        statusColor: "blue",
        from: t("demo.fromNy"),
        to: t("demo.toDubai"),
        type: t("cargoType.air"),
        eta: t("demo.etaDate"),
        steps: [
          { label: t("steps.orderPlaced"), date: t("demo.dates.order1"), done: true },
          { label: t("steps.pickedUp"), date: t("demo.dates.pickup1"), done: true },
          { label: t("steps.inTransit"), date: t("demo.dates.transit1"), done: true },
          { label: t("steps.customsClearance"), date: t("demo.dates.customs1"), done: false },
          { label: t("steps.outForDelivery"), date: t("demo.dates.out1"), done: false },
          { label: t("steps.delivered"), date: t("demo.dates.delivered1"), done: false },
        ],
      },
      YUU789012: {
        status: t("status.delivered"),
        statusColor: "green",
        from: t("demo.fromLa"),
        to: t("demo.toShanghai"),
        type: t("cargoType.sea"),
        eta: t("status.delivered"),
        steps: [
          { label: t("steps.orderPlaced"), date: t("demo.dates.order2"), done: true },
          { label: t("steps.pickedUp"), date: t("demo.dates.pickup2"), done: true },
          { label: t("steps.inTransit"), date: t("demo.dates.transit2"), done: true },
          { label: t("steps.customsClearance"), date: t("demo.dates.customs2"), done: true },
          { label: t("steps.outForDelivery"), date: t("demo.dates.out2"), done: true },
          { label: t("steps.delivered"), date: t("demo.dates.delivered2"), done: true },
        ],
      },
    }),
    [t],
  );

  const handleTrack = useCallback(async (trackingNumber) => {
    if (!trackingNumber.trim()) return;
    setLoading(true);
    setError(null);
    setTimeline(null);
    setEta(null);
    try {
      const apiResult = await api(`/tracking/${trackingNumber.trim()}`);
      const shipment = apiResult.data ?? apiResult;
      setResult(shipment);
      console.log("tracking response:", shipment);
      setNotFound(false);

      const id = shipment?.id;
      if (id) {
        try {
          const timelineRes = await api(`/tracking/${id}/timeline`);
          console.log("timeline response:", timelineRes);
          const timelineData = timelineRes?.data ?? timelineRes;
          const timelineList = Array.isArray(timelineData)
            ? timelineData
            : Array.isArray(timelineData?.events)
              ? timelineData.events
              : Array.isArray(timelineData?.steps)
                ? timelineData.steps
                : Array.isArray(timelineData?.timeline)
                  ? timelineData.timeline
                  : Array.isArray(timelineData?.data)
                    ? timelineData.data
                    : null;
          setTimeline(timelineList);
        } catch (timelineErr) {
          console.log("timeline error:", timelineErr);
          setTimeline(null);
        }

        try {
          const etaRes = await api(`/tracking/${id}/eta`);
          console.log("eta response:", etaRes);
          setEta(etaRes?.data ?? etaRes);
        } catch (etaErr) {
          console.log("eta error:", etaErr);
          setEta(null);
        }
      }
    } catch (err) {
      setError("Shipment not found. Please check the tracking number.");
      setResult(null);
      setTimeline(null);
      setEta(null);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!urlQuery) return;
    setInput(urlQuery);
    handleTrack(urlQuery);
  }, [urlQuery, handleTrack]);

  return (
    <>
      <section className="page-container min-w-0 py-6">
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
          <a href="/" className="hover:text-blue-500 no-underline text-gray-500">
            {t("common:common.main")}
          </a>
          <span>›</span>
          <span className="text-gray-900 font-medium">{t("breadcrumb.title")}</span>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 items-stretch min-w-0">
          <div className="flex-1 min-w-0 bg-blue-500 rounded-2xl sm:rounded-3xl px-5 sm:px-8 py-8 sm:py-10">
            <h1 className="text-2xl font-extrabold text-white mb-2">{t("title")}</h1>
            <p className="text-blue-100 text-sm mb-6">{t("subtitle")}</p>

            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <div className="flex-1 min-w-0 relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  <LuSearch className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder={t("searchPlaceholder")}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleTrack(input)}
                  className="w-full h-12 pl-10 pr-4 rounded-full bg-white border-none outline-none text-sm text-gray-900 font-[inherit]"
                />
              </div>
              <button
                onClick={() => handleTrack(input)}
                className="w-full sm:w-auto h-12 px-6 bg-gray-900 text-white text-sm font-bold uppercase tracking-wider rounded-full border-none cursor-pointer hover:bg-gray-700 transition-colors duration-150 font-[inherit] flex items-center gap-2"
              >
                {t("search")}
                <LuArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-blue-200 text-xs mb-3">
              {t("tryLabel")}{" "}
              <span className="underline cursor-pointer hover:text-white" onClick={() => setInput("YUU123456")}>
                YUU123456
              </span>{" "}
              {t("tryOr")}{" "}
              <span className="underline cursor-pointer hover:text-white" onClick={() => setInput("YUU789012")}>
                YUU789012
              </span>
            </p>

            <p className="text-blue-100 text-xs mb-3 text-center">{t("appPromo")}</p>
            <div className="flex flex-wrap gap-3 justify-center">
              <a href="#" className="flex items-center gap-2 bg-black text-white text-xs font-medium px-4 py-2.5 rounded-xl no-underline hover:bg-gray-800 transition-colors">
                <FaApple className="w-4 h-4" />
                {t("appStore")}
              </a>
              <a href="#" className="flex items-center gap-2 bg-black text-white text-xs font-medium px-4 py-2.5 rounded-xl no-underline hover:bg-gray-800 transition-colors">
                <FaGooglePlay className="w-4 h-4" />
                {t("googlePlay")}
              </a>
            </div>
          </div>

          <div className="w-full lg:w-[280px] lg:flex-shrink-0 bg-gray-50 border border-gray-100 rounded-2xl sm:rounded-3xl p-5 sm:p-6 flex flex-col items-center text-center gap-4 min-w-0">
            <p className="text-sm font-bold text-gray-900 leading-snug">{t("telegram.title")}</p>
            <a href="https://t.me/yuusell_bot" className="text-blue-500 text-sm font-semibold no-underline hover:underline">
              {t("telegram.bot")}
            </a>
            <div className="w-40 h-40 bg-white border border-gray-200 rounded-2xl flex items-center justify-center overflow-hidden">
              <img
                src="/qr-telegram.png"
                alt={t("telegram.qrAlt")}
                className="w-full h-full object-contain p-2"
                onError={(e) => {
                  e.target.style.display = "none";
                }}
              />
            </div>
            <p className="text-xs text-gray-400 leading-relaxed">{t("telegram.scanHint")}</p>
          </div>
        </div>

        {notFound && (
          <div className="mt-6 bg-red-50 border border-red-100 rounded-2xl px-6 py-5 text-center">
            <p className="text-red-500 font-semibold text-sm">{t("notFound")}</p>
          </div>
        )}

        {result && (
          <div className="mt-6 bg-white border border-gray-100 rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-sm min-w-0 overflow-hidden">
            <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
              <div>
                <p className="text-xs text-gray-400 mb-1">{t("result.trackingNumber")}</p>
                <p className="text-lg font-extrabold text-gray-900">{input.toUpperCase()}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">{t("result.status")}</p>
                <span className={`text-xs font-bold px-3 py-1 rounded-full ${STATUS_COLORS[STATUS_TO_COLOR[result.status] || "gray"].bg} ${STATUS_COLORS[STATUS_TO_COLOR[result.status] || "gray"].text}`}>
                  {result.status}
                </span>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">{t("result.from")}</p>
                <p className="text-sm font-semibold text-gray-900">{result.originAddress || "—"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">{t("result.to")}</p>
                <p className="text-sm font-semibold text-gray-900">{result.destinationAddress || "—"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">{t("result.type")}</p>
                <p className="text-sm font-semibold text-gray-900">{result.type || "—"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">{t("result.eta")}</p>
                <p className="text-sm font-semibold text-blue-500">
                  {(() => {
                    if (eta == null) return "—";
                    const raw =
                      typeof eta === "string" || typeof eta === "number"
                        ? eta
                        : eta?.eta ??
                          eta?.estimatedDelivery ??
                          eta?.estimatedArrival ??
                          eta?.estimatedDeliveryAt ??
                          eta?.date ??
                          eta?.value ??
                          null;
                    if (raw == null || raw === "") return "—";
                    const asDate = new Date(raw);
                    if (!Number.isNaN(asDate.getTime()) && String(raw).length > 4) {
                      return asDate.toLocaleString();
                    }
                    return String(raw);
                  })()}
                </p>
              </div>
            </div>

            {Array.isArray(timeline) && timeline.length > 0 && (
              <div className="tracking-steps">
                {timeline.map((step, i) => {
                  const done = Boolean(step?.done ?? step?.completed ?? step?.isCompleted ?? step?.isDone);
                  const label = step?.label || step?.status || step?.event || step?.title || step?.name || "—";
                  const dateRaw = step?.date || step?.createdAt || step?.timestamp || step?.occurredAt || step?.updatedAt;
                  const date =
                    dateRaw == null || dateRaw === ""
                      ? ""
                      : (() => {
                          const d = new Date(dateRaw);
                          return Number.isNaN(d.getTime()) ? String(dateRaw) : d.toLocaleDateString();
                        })();
                  return (
                    <div key={step?.id || i} className="flex items-center flex-1 min-w-[5.5rem] sm:min-w-0 shrink-0 sm:shrink">
                      <div className="flex flex-col items-center flex-1">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${done ? "bg-blue-500" : "bg-gray-100"}`}>
                          {done ? (
                            <LuCheck className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
                          ) : (
                            <div className="w-2 h-2 rounded-full bg-gray-300" />
                          )}
                        </div>
                        <p className={`text-xs font-semibold mt-2 text-center ${done ? "text-blue-500" : "text-gray-400"}`}>
                          {label}
                        </p>
                        <p className="text-[10px] text-gray-400 mt-0.5 text-center">{date}</p>
                      </div>
                      {i < timeline.length - 1 && (
                        <div
                          className={`h-0.5 flex-1 -mt-8 ${
                            Boolean(
                              timeline[i + 1]?.done ??
                                timeline[i + 1]?.completed ??
                                timeline[i + 1]?.isCompleted ??
                                timeline[i + 1]?.isDone,
                            )
                              ? "bg-blue-500"
                              : "bg-gray-200"
                          }`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <ServicesGrid className="mt-12" />
      </section>
    </>
  );
}
