import { useTranslation } from "react-i18next";
import ServicesGrid from "./ServicesGrid";

export default function Services() {
  const { t } = useTranslation();

  return (
    <section className="page-container py-10 sm:py-14 min-w-0">
      <div className="mb-7 sm:mb-9 max-w-2xl">
        <p className="ys-kicker mb-3">{t("services.kicker")}</p>
        <h2 className="ys-title text-ys-ink text-3xl sm:text-4xl mb-3">
          {t("services.title")}
        </h2>
        <p className="text-sm sm:text-base text-ys-muted">
          {t("services.subtitle")}
        </p>
      </div>

      <ServicesGrid />
    </section>
  );
}
