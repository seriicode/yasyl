import { Link } from "react-router-dom";
import { FaHome } from "react-icons/fa";
import { useTranslation } from "react-i18next";
import ServicesGrid from "../components/ServicesGrid";
import ContactForm from "../components/ContactForm";
import Footer from "../components/Footer";

export default function ShipNowPage() {
  const { t } = useTranslation("shipNow");

  return (
    <>
      <main className="page-container min-w-0 py-8 sm:py-12">
        <div className="mb-6 sm:mb-8">
          <p className="ys-kicker mb-3">YuuSell</p>
          <h1 className="ys-title text-ys-ink text-3xl sm:text-4xl mb-2 sm:mb-4">
            {t("title")}
          </h1>
          <p className="text-sm sm:text-base text-ys-muted">
            {t("subtitle")}
          </p>
        </div>


        <ServicesGrid />

        <div className="mt-10 sm:mt-12">
          <div className="ys-card p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 md:gap-6">
            <div className="flex items-center gap-4 min-w-0 flex-1">
              <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-ys-navy text-white shrink-0">
                <FaHome className="w-6 h-6" aria-hidden />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-ys-ink mb-1">
                  {t("domesticPromo.title")}
                </h2>
                <p className="text-sm text-ys-muted m-0">
                  {t("domesticPromo.description")}
                </p>
              </div>
            </div>
            <Link
              to="/domestic-shipping"
              className="ys-btn ys-btn-dark shrink-0 w-full md:w-auto md:ml-auto"
            >
              {t("domesticPromo.cta")}
            </Link>
          </div>
        </div>
      </main>

      <ContactForm />
      <Footer />
    </>
  );
}
