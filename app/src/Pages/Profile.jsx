import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import toast, { Toaster } from "react-hot-toast";
import { LuBell } from "react-icons/lu";
import Footer from "../components/Footer";
import PhoneInputField from "../components/PhoneInputField";
import { api } from "../utils/api";
import { logoutUser, isAuthenticated, getStoredUser, updateStoredUser } from "../utils/auth";

function StatusPill({ status }) {
  const style = useMemo(() => {
    const s = String(status || "").toLowerCase();
    if (s.includes("deliver")) return { bg: "bg-green-50", text: "text-green-700", dot: "bg-green-500" };
    if (s.includes("transit")) return { bg: "bg-blue-50", text: "text-blue-700", dot: "bg-blue-500" };
    if (s.includes("process")) return { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500" };
    return { bg: "bg-gray-100", text: "text-gray-700", dot: "bg-gray-400" };
  }, [status]);

  return (
    <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold ${style.bg} ${style.text}`}>
      <span className={`w-2 h-2 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}

function asText(value) {
  if (value == null || value === "") return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value === "object") {
    const nested = value.name ?? value.value ?? value.label ?? "";
    return typeof nested === "string" || typeof nested === "number" ? String(nested) : "";
  }
  return "";
}

function pickProfileField(src, key) {
  if (!src || typeof src !== "object") return "";
  const buckets = [
    src,
    src.data,
    src.customer,
    src.data?.customer,
    src.profile,
    src.location,
    src.addressInfo,
  ].filter((item) => item && typeof item === "object" && !Array.isArray(item));

  const aliases = {
    country: ["country", "countryName", "country_name"],
    city: ["city", "cityName", "city_name"],
    address: ["address", "addressLine1", "address_line_1", "street"],
  };
  const keys = aliases[key] || [key];

  for (const bucket of buckets) {
    for (const alias of keys) {
      const text = asText(bucket[alias]);
      if (text) return text;
    }
  }
  return "";
}

function mapProfileUser(payload, fallback = {}) {
  const src = payload?.data && typeof payload.data === "object" && !Array.isArray(payload.data)
    ? payload.data
    : payload || {};
  const nameParts = String(src.fullName || fallback.fullName || "").trim().split(/\s+/);
  const text = (value, alt = "") => {
    if (value == null || value === "") return alt;
    if (typeof value === "string") return value;
    if (typeof value === "number") return String(value);
    return alt;
  };
  return {
    id: text(src.id, fallback.id || ""),
    firstName: text(src.firstName, fallback.firstName || nameParts[0] || ""),
    lastName: text(src.lastName, fallback.lastName || nameParts.slice(1).join(" ") || ""),
    email: text(src.email, fallback.email || ""),
    phone: text(src.phone, fallback.phone || ""),
    country: pickProfileField(src, "country") || fallback.country || "",
    city: pickProfileField(src, "city") || fallback.city || "",
    address: pickProfileField(src, "address") || fallback.address || "",
    referralCode: text(src.referralCode, fallback.referralCode || ""),
  };
}

export default function ProfilePage() {
  const { t } = useTranslation("profile");
  const countryRef = useRef(null);
  const cityRef = useRef(null);
  const addressRef = useRef(null);
  const [user, setUser] = useState(null);
  const [shipments, setShipments] = useState([]);
  const [totalShipments, setTotalShipments] = useState(0);
  const [shipmentStats, setShipmentStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [walletLoading, setWalletLoading] = useState(true);
  const [walletUnavailable, setWalletUnavailable] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [showTxHistory, setShowTxHistory] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [referrals, setReferrals] = useState([]);
  const [referralCodeInput, setReferralCodeInput] = useState("");
  const [referralMessage, setReferralMessage] = useState(null);

  // Load user data from API
  useEffect(() => {
    if (!isAuthenticated()) {
      window.location.href = "/login";
      return;
    }
    setWalletLoading(true);
    Promise.all([
      api("/auth/me").catch((err) => ({ __meError: err })),
      api("/shipments?limit=3&page=1").catch((err) => ({ __shipmentsError: err })),
      api("/wallet/me").catch((err) => ({ __walletError: err })),
      api("/wallet/transactions?limit=5").catch(() => ({ data: [] })),
      api("/shipments/stats").catch((err) => ({ __statsError: err })),
      api("/notifications/unread-count").catch((err) => ({ __notifError: err })),
      api("/wallet/referrals").catch((err) => ({ __referralsError: err })),
    ])
      .then(([me, shipmentsData, walletData, txData, statsData, notifCountData, referralsData]) => {
        if (me?.__meError) {
          const stored = getStoredUser();
          if (stored) {
            setUser(mapProfileUser(stored));
          } else {
            setError("Failed to load profile");
          }
        } else {
          setUser(mapProfileUser(me, getStoredUser() || {}));
        }

        if (!shipmentsData?.__shipmentsError) {
          setShipments(shipmentsData.data?.data || []);
          setTotalShipments(shipmentsData.data?.meta?.total ?? 0);
        }

        if (walletData?.__walletError) {
          const err = walletData.__walletError;
          const is403 = err?.statusCode === 403 || err?.status === 403;
          if (is403 || err) {
            setWalletUnavailable(true);
            setWallet(null);
          }
        } else {
          setWalletUnavailable(false);
          setWallet(walletData?.data || null);
        }

        const txList = Array.isArray(txData?.data?.data)
          ? txData.data.data
          : Array.isArray(txData?.data)
            ? txData.data
            : [];
        setTransactions(txList.slice(0, 5));

        console.log("shipments/stats response:", statsData);
        if (!statsData?.__statsError) {
          setShipmentStats(statsData?.data ?? statsData ?? null);
        }

        console.log("unread-count response:", notifCountData);
        if (!notifCountData?.__notifError) {
          setUnreadCount(
            Number(
              notifCountData?.data?.count ??
                notifCountData?.data?.unreadCount ??
                notifCountData?.count ??
                notifCountData?.unreadCount ??
                0,
            ) || 0,
          );
        }

        console.log("referrals response:", referralsData);
        if (!referralsData?.__referralsError) {
          const list = Array.isArray(referralsData?.data?.data)
            ? referralsData.data.data
            : Array.isArray(referralsData?.data)
              ? referralsData.data
              : Array.isArray(referralsData?.referrals)
                ? referralsData.referrals
                : Array.isArray(referralsData)
                  ? referralsData
                  : [];
          setReferrals(list);
        }
      })
      .catch(() => setError("Failed to load profile"))
      .finally(() => {
        setLoading(false);
        setWalletLoading(false);
      });
  }, []);

  // TODO: confirm with backend whether /wallet/transfer endpoint itself should be disabled too, or just hidden from UI for now.

  const availableCredit = useMemo(() => {
    // TODO: wire to real credit_limit - credit_used from backend once that field exists on GET /wallet/me.
    const limit = Number(wallet?.creditLimit ?? wallet?.credit_limit ?? 0);
    const used = Number(wallet?.creditUsed ?? wallet?.credit_used ?? 0);
    return Math.max(0, limit - used);
  }, [wallet]);

  const copyToClipboard = async (value) => {
    try {
      await navigator.clipboard.writeText(String(value || ""));
      toast.success("Copied!");
    } catch (_) {
      toast.error("Failed to copy");
    }
  };

  const applyReferralCode = async () => {
    const code = referralCodeInput.trim();
    if (!code) return;
    setReferralMessage(null);
    try {
      const res = await api("/wallet/referral", {
        method: "POST",
        body: JSON.stringify({ referralCode: code }),
      });
      console.log("apply referral response:", res);
      setReferralMessage(res?.message || res?.data?.message || "Referral code applied!");
      setReferralCodeInput("");
    } catch (err) {
      console.log("apply referral error:", err);
      setReferralMessage(err?.message || "Failed to apply referral code");
    }
  };

  const toggleNotifications = async () => {
    const opening = !showNotifications;
    setShowNotifications(opening);
    if (opening && notifications.length === 0) {
      try {
        const res = await api("/notifications?limit=10");
        console.log("notifications list response:", res);
        const list = Array.isArray(res?.data?.data)
          ? res.data.data
          : Array.isArray(res?.data)
            ? res.data
            : Array.isArray(res)
              ? res
              : [];
        setNotifications(list);
      } catch (err) {
        console.log("notifications list error:", err);
        setNotifications([]);
      }
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      await api("/notifications/read-all", { method: "PATCH" });
      setUnreadCount(0);
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true, read: true })),
      );
    } catch (err) {
      console.log("mark-all-read error:", err);
    }
  };

  const markNotificationRead = async (id) => {
    if (!id) return;
    try {
      await api(`/notifications/${id}/read`, { method: "PATCH" });
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id ? { ...n, isRead: true, read: true } : n,
        ),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      console.log("mark-read error:", err);
    }
  };

  const stats = useMemo(() => {
    if (shipmentStats) {
      return {
        total: Number(shipmentStats?.total ?? shipmentStats?.totalShipments ?? 0) || 0,
        inTransit: Number(shipmentStats?.inTransit ?? shipmentStats?.in_transit ?? 0) || 0,
        delivered: Number(shipmentStats?.delivered ?? 0) || 0,
      };
    }
    const inTransit = shipments.filter((s) => String(s.status || "").toLowerCase().includes("transit")).length;
    const delivered = shipments.filter((s) => String(s.status || "").toLowerCase().includes("deliver")).length;
    return { total: totalShipments, inTransit, delivered };
  }, [shipments, totalShipments, shipmentStats]);

  const initials = useMemo(() => {
    if (!user) return "U";
    const a = String(user.firstName || "").trim()[0] || "U";
    const b = String(user.lastName || "").trim()[0] || "";
    return (a + b).toUpperCase();
  }, [user]);

  const updateField = (key) => (e) => {
    const value = e.target.value;
    setUser((u) => (u ? { ...u, [key]: value } : u));
  };

  const onSave = async () => {
    setSaving(true);
    try {
      const payload = {
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        phone: user.phone || "",
        country: (countryRef.current?.value ?? user.country ?? "").trim(),
        city: (cityRef.current?.value ?? user.city ?? "").trim(),
        address: (addressRef.current?.value ?? user.address ?? "").trim(),
      };
      const saved = await api("/auth/me", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      const nextUser = mapProfileUser(saved, { ...user, ...payload });
      setUser(nextUser);
      updateStoredUser({
        id: nextUser.id,
        firstName: nextUser.firstName,
        lastName: nextUser.lastName,
        email: nextUser.email,
        phone: nextUser.phone,
        country: nextUser.country,
        city: nextUser.city,
        address: nextUser.address,
        referralCode: nextUser.referralCode,
      });
      toast.success("Profile saved!");
    } catch (err) {
      toast.error("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">Loading...</div>
      </div>
    );

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3 px-4">
        <p className="text-gray-700 font-medium">{error || "Failed to load profile"}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-5 py-2.5 rounded-full bg-blue-500 text-white text-sm font-semibold border-none cursor-pointer hover:bg-blue-600"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <>
      <section className="page-container py-4 sm:py-6 min-w-0">
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-6 relative">
          <a href="/" className="hover:text-blue-500 no-underline text-gray-500">
            {t("common:common.main")}
          </a>
          <span>›</span>
          <span className="text-gray-900 font-medium">{t("breadcrumb.title")}</span>

          <div className="ml-auto relative">
            <button
              type="button"
              onClick={toggleNotifications}
              className="relative flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 border-none cursor-pointer hover:bg-gray-200 transition-colors text-gray-700"
              aria-label="Notifications"
            >
              <LuBell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-[min(100vw-2rem,22rem)] bg-white border border-gray-100 rounded-2xl shadow-lg overflow-hidden">
                <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-gray-100">
                  <p className="text-sm font-bold text-gray-900">Notifications</p>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-xs font-semibold text-blue-500 bg-transparent border-none cursor-pointer hover:text-blue-600"
                  >
                    Mark all as read
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-sm text-gray-400 text-center">No notifications</p>
                  ) : (
                    notifications.map((n) => {
                      const isUnread = !(n.isRead ?? n.read ?? false);
                      const title = n.title || n.subject || n.type || "Notification";
                      const message = n.message || n.body || n.content || "";
                      const dateRaw = n.createdAt || n.date || n.updatedAt;
                      return (
                        <button
                          key={n.id || title}
                          type="button"
                          onClick={() => markNotificationRead(n.id)}
                          className={`w-full text-left px-4 py-3 border-none border-b border-gray-50 last:border-b-0 cursor-pointer transition-colors ${
                            isUnread ? "bg-blue-50/60 hover:bg-blue-50" : "bg-white hover:bg-gray-50"
                          }`}
                        >
                          <p className={`text-sm ${isUnread ? "font-bold text-gray-900" : "font-medium text-gray-700"}`}>
                            {title}
                          </p>
                          {message ? (
                            <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{message}</p>
                          ) : null}
                          {dateRaw ? (
                            <p className="text-[10px] text-gray-400 mt-1">
                              {new Date(dateRaw).toLocaleString()}
                            </p>
                          ) : null}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="bg-gray-50 rounded-2xl sm:rounded-3xl p-5 sm:p-8">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-blue-500 text-white flex items-center justify-center font-extrabold text-lg">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="text-base font-bold text-gray-900 truncate">
                    {`${user.firstName || ""} ${user.lastName || ""}`.trim()}
                  </p>
                  <p className="text-sm text-gray-500 truncate">{user.email}</p>
                </div>
              </div>

              <div className="h-px bg-gray-200 my-6" />

              <div className="grid grid-cols-3 gap-2 sm:gap-3 min-w-0">
                <div className="bg-white rounded-xl sm:rounded-2xl p-2.5 sm:p-4 min-w-0">
                  <p className="text-[10px] sm:text-xs text-gray-400 truncate">{t("stats.total")}</p>
                  <p className="text-lg sm:text-xl font-extrabold text-gray-900 mt-1">{stats.total}</p>
                </div>
                <div className="bg-white rounded-xl sm:rounded-2xl p-2.5 sm:p-4 min-w-0">
                  <p className="text-[10px] sm:text-xs text-gray-400 truncate">{t("stats.inTransit")}</p>
                  <p className="text-lg sm:text-xl font-extrabold text-gray-900 mt-1">{stats.inTransit}</p>
                </div>
                <div className="bg-white rounded-xl sm:rounded-2xl p-2.5 sm:p-4 min-w-0">
                  <p className="text-[10px] sm:text-xs text-gray-400 truncate">{t("stats.delivered")}</p>
                  <p className="text-lg sm:text-xl font-extrabold text-gray-900 mt-1">{stats.delivered}</p>
                </div>
              </div>

              <div className="h-px bg-gray-200 my-6" />

              <div className="flex flex-col gap-3">
                <button
                  className="w-full bg-white text-red-600 text-sm font-semibold px-4 py-3 rounded-2xl border border-red-100 cursor-pointer hover:bg-red-50 transition-colors"
                  onClick={async () => {
                    await logoutUser();
                    window.location.href = "/login";
                  }}
                >
                  {t("actions.logout")}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="w-full min-h-[44px] bg-blue-500 text-white text-xs font-bold uppercase tracking-widest px-6 py-2.5 rounded-full border-none cursor-pointer hover:bg-blue-600 transition-colors duration-150 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {saving ? t("saving") : t("save")}
            </button>

            <div className="bg-gray-50 rounded-2xl sm:rounded-3xl p-5 sm:p-6 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-gray-700 font-medium min-w-0 truncate">
                  Referral code: {user?.referralCode || wallet?.referralCode || user?.id}
                </p>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      copyToClipboard(user?.referralCode || wallet?.referralCode || user?.id)
                    }
                    className="text-sm font-semibold text-blue-500 underline underline-offset-2 bg-transparent border-none cursor-pointer hover:text-blue-600"
                  >
                    copy
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const code = user?.referralCode || wallet?.referralCode || user?.id;
                      if (!code) return;
                      copyToClipboard(`${window.location.origin}/signup?referral=${code}`);
                    }}
                    className="text-sm font-semibold text-blue-500 underline underline-offset-2 bg-transparent border-none cursor-pointer hover:text-blue-600"
                  >
                    Copy referral link
                  </button>
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-gray-900">
                  Referred users ({referrals.length})
                </p>
                {referrals.length > 0 && (
                  <div className="mt-2 flex flex-col gap-1.5">
                    {referrals.map((r, i) => {
                      const name =
                        r?.name ||
                        r?.fullName ||
                        [r?.firstName, r?.lastName].filter(Boolean).join(" ") ||
                        r?.email ||
                        r?.user?.email ||
                        r?.user?.name ||
                        "User";
                      const email = r?.email || r?.user?.email || "";
                      return (
                        <div
                          key={r?.id || r?.userId || i}
                          className="bg-white rounded-xl px-3.5 py-2 border border-gray-100"
                        >
                          <p className="text-sm font-medium text-gray-900 truncate">{name}</p>
                          {email && name !== email ? (
                            <p className="text-xs text-gray-500 truncate">{email}</p>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={referralCodeInput}
                  onChange={(e) => setReferralCodeInput(e.target.value)}
                  placeholder="Enter referral code"
                  className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-white border border-gray-200 outline-none text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-400"
                />
                <button
                  type="button"
                  onClick={applyReferralCode}
                  disabled={!referralCodeInput.trim()}
                  className="h-10 px-4 rounded-full bg-blue-500 text-white text-sm font-bold border-none cursor-pointer hover:bg-blue-600 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Apply
                </button>
              </div>
              {referralMessage && (
                <p className="text-xs text-gray-600 font-medium">{referralMessage}</p>
              )}
            </div>
          </div>

          <div className="lg:col-span-8 flex flex-col gap-6">
            <div className="rounded-2xl shadow-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white p-5 sm:p-8">
              {walletLoading ? (
                <p className="text-white/90 text-sm font-medium">Loading wallet...</p>
              ) : walletUnavailable ? (
                <p className="text-white/90 text-sm font-medium">Wallet unavailable</p>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <h2 className="text-xl sm:text-2xl font-bold">
                      My Wallet
                    </h2>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/20 text-xs font-bold tracking-wide">
                      {wallet?.currency || "USD"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                    <div className="rounded-2xl bg-white/15 p-4 min-w-0 h-full flex flex-col">
                      <p className="text-xs font-semibold text-white/70 uppercase tracking-wide">
                        Available Balance
                      </p>
                      <p className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
                        ${Number(wallet?.balance ?? 0).toFixed(2)}
                      </p>
                      <p className="text-sm text-white/80 mt-1.5 font-medium">
                        Bonus: ${Number(wallet?.bonusBalance ?? 0).toFixed(2)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white/15 p-4 min-w-0 h-full flex flex-col">
                      <p className="text-xs font-semibold text-white/70 uppercase tracking-wide">
                        Available Credit
                      </p>
                      <p className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
                        ${availableCredit.toFixed(2)}
                      </p>
                      <p className="text-sm text-white/80 mt-1.5 font-medium">
                        (15-Day Net Term)
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 mt-4">
                    <p className="text-sm text-white/80 font-medium min-w-0 truncate">
                      Your ID: {user?.id}
                    </p>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(user?.id)}
                      className="text-sm font-semibold text-white/90 underline underline-offset-2 bg-transparent border-none cursor-pointer hover:text-white shrink-0"
                    >
                      copy ID
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 mt-6">
                    <button
                      type="button"
                      onClick={() => setShowTxHistory((v) => !v)}
                      className="w-full sm:w-auto text-left sm:text-center text-sm font-semibold text-white/90 underline underline-offset-2 bg-transparent border-none cursor-pointer hover:text-white"
                    >
                      Transaction History
                    </button>
                  </div>

                  {showTxHistory && (
                    <div className="mt-5 pt-4 border-t border-white/20">
                      {transactions.length === 0 ? (
                        <p className="text-sm text-white/70">No recent transactions</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[280px] text-left border-separate border-spacing-y-2">
                            <thead>
                              <tr className="text-xs text-white/70">
                                <th className="font-semibold pb-2 pr-3">Date</th>
                                <th className="font-semibold pb-2 pr-3">Type</th>
                                <th className="font-semibold pb-2 text-right">Amount</th>
                              </tr>
                            </thead>
                            <tbody>
                              {transactions.map((tx, i) => {
                                const rawType = String(tx.type || "").toUpperCase();
                                const isCredit = ["TRANSFER_IN", "BONUS", "REFERRAL"].includes(rawType);
                                const isDebit = ["TRANSFER_OUT", "FEE", "COMMISSION"].includes(rawType);
                                const amountNum = Number(tx.amount ?? 0);
                                const amountAbs = Math.abs(amountNum).toFixed(2);
                                let amountDisplay = `$${amountAbs}`;
                                let amountClass = "text-sm font-bold text-white";
                                if (isCredit) {
                                  amountDisplay = `+$${amountAbs}`;
                                  amountClass = "text-sm font-bold text-emerald-300";
                                } else if (isDebit) {
                                  amountDisplay = `-$${amountAbs}`;
                                  amountClass = "text-sm font-bold text-white/90";
                                }
                                const dateValue = tx.createdAt || tx.date;
                                return (
                                  <tr
                                    key={tx.id || i}
                                    className="bg-white/10"
                                  >
                                    <td className="text-xs text-white/70 rounded-l-xl px-3.5 py-2.5 whitespace-nowrap">
                                      {dateValue
                                        ? new Date(dateValue).toLocaleDateString()
                                        : "—"}
                                    </td>
                                    <td className="text-sm font-semibold px-3.5 py-2.5 truncate max-w-[140px]">
                                      {tx.type || tx.description || "Transaction"}
                                    </td>
                                    <td className={`rounded-r-xl px-3.5 py-2.5 text-right whitespace-nowrap ${amountClass}`}>
                                      {amountDisplay}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="bg-gray-50 rounded-2xl sm:rounded-3xl p-5 sm:p-8">
              <h2 className="text-base font-bold text-gray-900 mb-5">{t("personalDetails")}</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-gray-500">{t("fields.firstName")}</span>
                  <input
                    value={user.firstName ?? ""}
                    onChange={updateField("firstName")}
                    className="h-11 px-4 rounded-2xl bg-white border border-gray-200 outline-none text-sm text-gray-900 focus:border-blue-400"
                  />
                </label>

                <label className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-gray-500">{t("fields.lastName")}</span>
                  <input
                    value={user.lastName ?? ""}
                    onChange={updateField("lastName")}
                    className="h-11 px-4 rounded-2xl bg-white border border-gray-200 outline-none text-sm text-gray-900 focus:border-blue-400"
                  />
                </label>

                <label className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-gray-500">{t("fields.email")}</span>
                  <input
                    value={user.email ?? ""}
                    onChange={updateField("email")}
                    className="h-11 px-4 rounded-2xl bg-white border border-gray-200 outline-none text-sm text-gray-900 focus:border-blue-400"
                  />
                </label>

                <PhoneInputField
                  label={t("fields.phone")}
                  variant="default"
                  value={user.phone ?? ""}
                  onChange={(v) => setUser((u) => (u ? { ...u, phone: v || "" } : u))}
                  className="[&_label]:text-xs [&_label]:font-semibold [&_label]:text-gray-500"
                />

                <label className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-gray-500">{t("fields.country")}</span>
                  <input
                    ref={countryRef}
                    name="country"
                    autoComplete="country-name"
                    defaultValue={user.country ?? ""}
                    className="h-11 px-4 rounded-2xl bg-white border border-gray-200 outline-none text-sm text-gray-900 focus:border-blue-400"
                  />
                </label>

                <label className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-gray-500">{t("fields.city")}</span>
                  <input
                    ref={cityRef}
                    name="city"
                    autoComplete="address-level2"
                    defaultValue={user.city ?? ""}
                    className="h-11 px-4 rounded-2xl bg-white border border-gray-200 outline-none text-sm text-gray-900 focus:border-blue-400"
                  />
                </label>

                <label className="flex flex-col gap-2 md:col-span-2">
                  <span className="text-xs font-semibold text-gray-500">{t("fields.address")}</span>
                  <input
                    ref={addressRef}
                    name="address"
                    autoComplete="street-address"
                    defaultValue={user.address ?? ""}
                    className="h-11 px-4 rounded-2xl bg-white border border-gray-200 outline-none text-sm text-gray-900 focus:border-blue-400"
                  />
                </label>
              </div>
            </div>

            <div className="bg-gray-50 rounded-2xl sm:rounded-3xl p-5 sm:p-8">
              <div className="flex items-center justify-between gap-4 mb-5">
                <h2 className="text-base font-bold text-gray-900">{t("shipments.title")}</h2>
                <a href="/track" className="text-sm font-semibold text-blue-500 no-underline hover:text-blue-600">
                  {t("shipments.goToTracking")}
                </a>
              </div>

              <div className="flex flex-col gap-3">
                {shipments.map((s) => (
                  <div key={s.id} className="bg-white border border-gray-200 rounded-2xl p-4 flex flex-col md:flex-row md:items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-gray-900">{s.trackingNumber}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {s.sender?.city} → {s.recipient?.city}
                      </p>
                    </div>
                    <div className="flex items-center justify-between md:justify-end gap-3">
                      <StatusPill status={s.status} />
                      <button
                        className="text-xs font-bold uppercase tracking-widest px-4 py-2 rounded-full border-none cursor-pointer bg-gray-100 hover:bg-gray-200 transition-colors"
                        onClick={() => { window.location.href = `/shipments/${s.id}`; }}
                      >
                        {t("shipments.details")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />

      <Toaster position="top-right" />
    </>
  );
}
