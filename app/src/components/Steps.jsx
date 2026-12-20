import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LuBox, LuCalculator, LuPackage, LuPlane, LuTruck } from "react-icons/lu";
import { isAuthenticated } from "../utils/auth";

export default function ShippingProcess() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleSendParcel = () => {
    if (!isAuthenticated()) {
      navigate("/signup?redirect=/ship-now");
      return;
    }
    navigate("/ship-now");
  };

  const steps = [
    { num: "01", Icon: LuCalculator, titleKey: "step1", altKey: "step1" },
    { num: "02", Icon: LuTruck, titleKey: "step2", altKey: "step2" },
    { num: "03", Icon: LuPackage, titleKey: "step3", altKey: "step3" },
    { num: "04", Icon: LuPlane, titleKey: "step4", altKey: "step4" },
  ];

  return (
    <section className="py-10 sm:py-16 min-w-0">
      <div className="page-container">
        <div className="max-w-2xl mb-8 sm:mb-12">
          <p className="ys-kicker mb-3">{t("steps.kicker")}</p>
          <h2 className="ys-title text-ys-ink text-3xl sm:text-4xl mb-3">
            {t("steps.title")}
          </h2>
          <p className="text-ys-muted text-base">
            {t("steps.subtitle")}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5">
          {steps.map((step) => (
            <div key={step.num} className="ys-card p-5 sm:p-6 relative">
              <div className="flex items-center justify-between mb-6">
                <span className="text-xs font-extrabold tracking-[0.18em] text-ys-brand">{step.num}</span>
                <step.Icon className="w-7 h-7 text-ys-brand" aria-label={t(`steps.${step.altKey}.title`)} />
              </div>
              <h3 className="text-lg font-extrabold text-ys-ink mb-2">
                {t(`steps.${step.titleKey}.title`)}
              </h3>
              <p className="text-ys-muted text-sm leading-relaxed">
                {t(`steps.${step.titleKey}.description`)}
              </p>
            </div>
          ))}

          <div className="rounded-[1.35rem] bg-ys-brand p-5 sm:p-6 text-white flex flex-col">
            <LuBox className="w-7 h-7 mb-6" aria-label={t("steps.cta.title")} />
            <h3 className="text-lg font-extrabold mb-2">
              {t("steps.cta.title")}
            </h3>
            <p className="text-blue-100 text-sm leading-relaxed flex-1">
              {t("steps.cta.description")}
            </p>
            <button
              type="button"
              onClick={handleSendParcel}
              className="w-full bg-white text-ys-ink font-bold py-3 rounded-full hover:bg-blue-50 transition-colors mt-4 border-none cursor-pointer font-[inherit]"
            >
              {t("steps.cta.button")}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
