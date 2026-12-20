import { useTranslation } from "react-i18next";
import Footer from "../components/Footer";
import ServicesGrid from "../components/ServicesGrid";

export default function ServicesHead() {
  const { t } = useTranslation("servicesHead");

  return (
    <>
      <section className="page-container min-w-0 py-12">
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
          <a href="/" className="hover:text-blue-500 no-underline text-gray-500">
            {t("common:common.main")}
          </a>
          <span>›</span>
          <span className="text-gray-900 font-medium">{t("breadcrumb.title")}</span>
        </div>

        <div className="mb-8 max-w-2xl">
          <p className="ys-kicker mb-3">YuuSell</p>
          <h1 className="ys-title text-ys-ink text-3xl sm:text-4xl">{t("breadcrumb.title")}</h1>
        </div>
        <ServicesGrid />
      </section>
      <Footer />
    </>
  );
}
