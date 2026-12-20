import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LuArrowRight, LuCalculator, LuPackage, LuSearch } from "react-icons/lu";
import { isAuthenticated } from "../utils/auth";

export default function HeroHome() {
  const { t } = useTranslation("home");
  const navigate = useNavigate();

  const goShip = () => {
    if (!isAuthenticated()) {
      navigate("/signup?redirect=/ship-now");
      return;
    }
    navigate("/ship-now");
  };

  return (
    <section className="page-container pt-5 sm:pt-8 pb-4 min-w-0">
      <div className="relative overflow-hidden rounded-[1.75rem] sm:rounded-[2.25rem] bg-ys-navy text-white min-h-[520px] lg:min-h-[580px]">
        <div className="absolute inset-0">
          <img
            src="/banner1.png"
            alt=""
            className="h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(8,20,38,0.96)_0%,rgba(8,20,38,0.78)_46%,rgba(31,75,255,0.28)_100%)]" />
        </div>

        <div className="relative z-10 grid lg:grid-cols-[1.15fr_0.85fr] gap-8 lg:gap-10 px-5 py-8 sm:px-10 sm:py-12 lg:px-14 lg:py-16 items-center">
          <div className="min-w-0">
            <p className="ys-kicker text-cyan-300 mb-4">{t("hero.kicker")}</p>
            <h1 className="ys-title text-white text-[2.15rem] sm:text-5xl lg:text-[3.6rem] max-w-xl" style={{ color: "#fff" }}>
              {t("hero.title")}
            </h1>
            <p className="mt-5 max-w-lg text-sm sm:text-base text-slate-200 leading-relaxed">
              {t("hero.subtitle")}
            </p>

            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <button type="button" onClick={goShip} className="ys-btn ys-btn-primary">
                {t("hero.primaryCta")}
                <LuArrowRight className="w-4 h-4" />
              </button>
              <Link to="/calculate" className="ys-btn ys-btn-ghost">
                <LuCalculator className="w-4 h-4" />
                {t("hero.secondaryCta")}
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-3 max-w-lg">
              {[
                ["hero.stats.modesValue", "hero.stats.modesLabel"],
                ["hero.stats.countriesValue", "hero.stats.countriesLabel"],
                ["hero.stats.trackValue", "hero.stats.trackLabel"],
              ].map(([valueKey, labelKey]) => (
                <div key={valueKey} className="rounded-2xl border border-white/10 bg-white/5 px-3 py-3">
                  <p className="text-lg sm:text-xl font-extrabold tracking-tight">{t(valueKey)}</p>
                  <p className="text-[11px] sm:text-xs text-slate-300 mt-1 leading-snug">{t(labelKey)}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="ys-card bg-white text-ys-ink p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-ys-brand mb-2">
              {t("hero.panelKicker")}
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mb-5">
              {t("hero.panelTitle")}
            </h2>

            <div className="flex flex-col gap-3">
              <Link
                to="/track"
                className="flex items-center gap-3 rounded-2xl border border-ys-line bg-ys-bg px-4 py-3.5 no-underline text-inherit hover:border-ys-brand transition-colors"
              >
                <span className="w-10 h-10 rounded-xl bg-white text-ys-brand flex items-center justify-center border border-ys-line">
                  <LuSearch className="w-4 h-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold">{t("hero.actions.trackTitle")}</span>
                  <span className="block text-xs text-ys-muted">{t("hero.actions.trackText")}</span>
                </span>
              </Link>

              <Link
                to="/calculate"
                className="flex items-center gap-3 rounded-2xl border border-ys-line bg-ys-bg px-4 py-3.5 no-underline text-inherit hover:border-ys-brand transition-colors"
              >
                <span className="w-10 h-10 rounded-xl bg-white text-ys-brand flex items-center justify-center border border-ys-line">
                  <LuCalculator className="w-4 h-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold">{t("hero.actions.calcTitle")}</span>
                  <span className="block text-xs text-ys-muted">{t("hero.actions.calcText")}</span>
                </span>
              </Link>

              <button
                type="button"
                onClick={goShip}
                className="flex items-center gap-3 rounded-2xl border border-ys-line bg-ys-bg px-4 py-3.5 text-left hover:border-ys-brand transition-colors cursor-pointer font-[inherit]"
              >
                <span className="w-10 h-10 rounded-xl bg-ys-brand text-white flex items-center justify-center">
                  <LuPackage className="w-4 h-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold">{t("hero.actions.shipTitle")}</span>
                  <span className="block text-xs text-ys-muted">{t("hero.actions.shipText")}</span>
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
