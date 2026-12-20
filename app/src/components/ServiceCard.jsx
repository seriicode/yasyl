import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LuArrowUpRight } from "react-icons/lu";

export default function ServiceCard({ service, className = "" }) {
  const { t } = useTranslation();
  const title = t(`services.items.${service.key}.title`);
  const description = t(`services.items.${service.key}.description`);

  return (
    <article
      className={`ys-card group flex flex-col h-full min-w-0 overflow-hidden ${className}`}
    >
      <div className="relative w-full aspect-[16/10] overflow-hidden shrink-0">
        <img
          src={service.image}
          alt={title}
          className="w-full h-full max-w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ys-navy/50 to-transparent" />
      </div>

      <div className="flex flex-col flex-1 p-4 sm:p-5 min-w-0">
        <h3 className="text-base sm:text-lg font-extrabold text-ys-ink tracking-tight leading-tight mb-2">
          {title}
        </h3>

        <p className="text-sm text-ys-muted leading-relaxed mb-4 min-w-0 flex-1">
          {description}
        </p>

        <Link
          to={service.path}
          className="inline-flex items-center justify-between w-full shrink-0 min-h-[44px] mt-auto
            bg-ys-navy text-white text-sm font-semibold
            px-4 py-2.5 rounded-full
            hover:bg-ys-brand transition-colors duration-150 no-underline"
        >
          {t("serviceCard.moreDetails")}
          <LuArrowUpRight className="w-4 h-4" />
        </Link>
      </div>
    </article>
  );
}
