import { useState } from "react";
import { useTranslation } from "react-i18next";
import { LuChevronDown, LuMail, LuMapPin, LuPhone } from "react-icons/lu";
import yuuLogo from "../logo/logo.svg";
import { ReviewModal } from "./ReviewModal";

const LINK_COLUMNS = [
  [
    { labelKey: "aboutUs", href: "/aboutus" },
    { labelKey: "services", href: "/serviceshead" },
    { labelKey: "support", href: "/support" },
    { labelKey: "news", href: "/news" },
    { labelKey: "faq", href: "/faq" },
  ],
  [
    { labelKey: "yuuSellShopping", href: "/online-stores" },
    { labelKey: "privacyPolicy", href: "/privacy" },
    { labelKey: "refundPolicy", href: "/refund-policy" },
    { labelKey: "termsOfService", href: "/terms-of-service" },
    { labelKey: "prohibitedItems", href: "/prohibited-items" },
    { labelKey: "shippingMethods", href: "/shippingmethod" },
  ],
];

function FooterAccordion({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="lg:hidden border-b border-white/10 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between py-4 text-left bg-transparent border-none cursor-pointer font-[inherit]"
        aria-expanded={open}
      >
        <span className="text-sm font-bold text-white uppercase tracking-wide">{title}</span>
        <LuChevronDown
          className={`w-5 h-5 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      <div
        className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? "grid-rows-[1fr] pb-5" : "grid-rows-[0fr]"}`}
      >
        <div className="overflow-hidden min-w-0">{children}</div>
      </div>
    </div>
  );
}

function FooterLinksContent() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap gap-x-10 gap-y-4 sm:gap-x-14">
      {LINK_COLUMNS.map((column, i) => (
        <ul key={i} className="flex flex-col gap-2.5 min-w-[8.5rem]">
          {column.map((link) => (
            <li key={link.labelKey}>
              <a
                href={link.href}
                className="text-xs font-semibold text-slate-300 uppercase tracking-wide no-underline hover:text-white hover:translate-x-0.5 inline-block transition-all duration-150"
              >
                {t(`footer.links.${link.labelKey}`)}
              </a>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

const CONTACT_EMAIL = "info@yuusell.com";
const GMAIL_COMPOSE = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT_EMAIL)}`;

function FooterContactContent() {
  const { t } = useTranslation();

  const contact = [
    {
      labelKey: "email",
      href: GMAIL_COMPOSE,
      value: CONTACT_EMAIL,
      icon: <LuMail className="w-5 h-5" aria-hidden="true" />,
      external: true,
    },
    {
      labelKey: "phone",
      href: "tel:+19412889573",
      value: "(+1) 941 288 95 73",
      icon: <LuPhone className="w-5 h-5" aria-hidden="true" />,
    },
    {
      labelKey: "location",
      value: t("footer.contact.locationValue"),
      icon: <LuMapPin className="w-5 h-5" aria-hidden="true" />,
    },
  ];

  return (
    <ul className="flex flex-col gap-4">
      {contact.map((item) => {
        const inner = (
          <>
            <span className="w-9 h-9 shrink-0 rounded-lg bg-white/10 text-cyan-300 flex items-center justify-center">
              {item.icon}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className="text-[11px] font-bold text-white uppercase tracking-widest mb-0.5">
                {t(`footer.contact.${item.labelKey}`)}
              </p>
              <p className="text-sm text-slate-300 leading-relaxed break-words m-0">{item.value}</p>
            </div>
          </>
        );

        return (
          <li key={item.labelKey}>
            {item.href ? (
              <a
                href={item.href}
                {...(item.external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="flex items-start gap-3 no-underline text-inherit cursor-pointer hover:[&_p:last-child]:text-blue-500 transition-colors"
              >
                {inner}
              </a>
            ) : (
              <div className="flex items-start gap-3">{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function FooterNewsletter({ name, setName, email, setEmail, agreeEmail, setAgreeEmail, agreePhone, setAgreePhone }) {
  const { t } = useTranslation();

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl sm:rounded-3xl p-5 sm:p-6 flex flex-col gap-4 h-full">
      <div>
        <h3 className="text-white font-bold text-sm uppercase tracking-wide text-center mb-2">
          {t("footer.newsletter.title")}
        </h3>
        <p className="text-slate-300 text-xs text-center leading-relaxed">
          {t("footer.newsletter.description")}
        </p>
      </div>

      <input
        type="text"
        placeholder={t("footer.newsletter.namePlaceholder")}
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="w-full min-h-[44px] px-4 rounded-xl bg-white border-none outline-none text-sm text-gray-900 font-[inherit] placeholder:text-gray-400"
      />

      <input
        type="email"
        placeholder={t("footer.newsletter.emailPlaceholder")}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="w-full min-h-[44px] px-4 rounded-xl bg-white border-none outline-none text-sm text-gray-900 font-[inherit] placeholder:text-gray-400"
      />

      <label className="flex items-start gap-2.5 cursor-pointer">
        <input
          type="checkbox"
          checked={agreeEmail}
          onChange={(e) => setAgreeEmail(e.target.checked)}
          className="mt-1 shrink-0 accent-white w-4 h-4"
        />
        <span className="text-xs text-slate-300 leading-relaxed">
          {t("footer.newsletter.agreeEmail")}
        </span>
      </label>

      <label className="flex items-start gap-2.5 cursor-pointer">
        <input
          type="checkbox"
          checked={agreePhone}
          onChange={(e) => setAgreePhone(e.target.checked)}
          className="mt-1 shrink-0 accent-white w-4 h-4"
        />
        <span className="text-xs text-slate-300 leading-relaxed">
          {t("footer.newsletter.agreePhone")}
        </span>
      </label>

      <button
        type="button"
        className="w-full min-h-[44px] bg-ys-brand text-white text-sm font-bold uppercase tracking-wider rounded-full border-none cursor-pointer hover:bg-ys-brand-dark hover:shadow-md active:scale-[0.98] transition-all duration-150 font-[inherit] mt-1"
      >
        {t("footer.newsletter.subscribe")}
      </button>
    </div>
  );
}

export default function Footer() {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [agreeEmail, setAgreeEmail] = useState(false);
  const [agreePhone, setAgreePhone] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const newsletterProps = {
    name,
    setName,
    email,
    setEmail,
    agreeEmail,
    setAgreeEmail,
    agreePhone,
    setAgreePhone,
  };

  return (
    <footer className="bg-ys-navy text-white border-t border-white/10 min-w-0">
      <div className="page-container py-10 sm:py-14">
        <div className="hidden lg:grid lg:grid-cols-12 gap-8 xl:gap-10 min-w-0">
          <div className="lg:col-span-3 flex flex-col gap-5 min-w-0">
            <a href="/" className="inline-flex items-center gap-2.5 no-underline w-fit group">
              <span className="inline-flex items-center rounded-xl bg-white px-2.5 py-1.5">
                <img src={yuuLogo} alt={t("footer.brand.name")} className="h-8 w-auto transition-transform duration-200 group-hover:scale-105" />
              </span>
            </a>
            <p className="text-sm text-slate-300 leading-relaxed">
              {t("footer.brand.tagline")}
            </p>
            <button
              type="button"
              onClick={() => setReviewOpen(true)}
              className="w-fit min-h-[44px] px-5 bg-ys-brand text-white text-xs font-bold uppercase tracking-widest rounded-full border-none cursor-pointer hover:bg-ys-brand-dark hover:shadow-lg hover:shadow-blue-500/25 active:scale-[0.98] transition-all duration-150 font-[inherit]"
            >
              {t("footer.brand.writeReview")}
            </button>
          </div>

          <div className="lg:col-span-2 min-w-0">
            <h2 className="text-xs font-bold text-white uppercase tracking-widest mb-5">
              {t("footer.sections.usefulLinks")}
            </h2>
            <FooterLinksContent />
          </div>

          <div className="lg:col-span-3 min-w-0">
            <h2 className="text-xs font-bold text-white uppercase tracking-widest mb-5">
              {t("footer.sections.contactUs")}
            </h2>
            <FooterContactContent />
          </div>

          <div className="lg:col-span-4 min-w-0">
            <FooterNewsletter {...newsletterProps} />
          </div>
        </div>

        <div className="hidden md:grid lg:hidden md:grid-cols-2 gap-6 min-w-0">
          <div className="flex flex-col gap-5 min-w-0">
            <a href="/" className="inline-flex items-center gap-2.5 no-underline w-fit">
              <span className="inline-flex items-center rounded-xl bg-white px-2.5 py-1.5">
                <img src={yuuLogo} alt={t("footer.brand.name")} className="h-8 w-auto" />
              </span>
            </a>
            <p className="text-sm text-slate-300 leading-relaxed">
              {t("footer.brand.tagline")}
            </p>
            <button
              type="button"
              onClick={() => setReviewOpen(true)}
              className="w-fit min-h-[44px] px-5 bg-ys-brand text-white text-xs font-bold uppercase tracking-widest rounded-full border-none cursor-pointer hover:bg-ys-brand-dark transition-colors font-[inherit]"
            >
              {t("footer.brand.writeReview")}
            </button>
          </div>
          <FooterNewsletter {...newsletterProps} />
          <div className="min-w-0">
            <h2 className="text-xs font-bold text-white uppercase tracking-widest mb-4">
              {t("footer.sections.usefulLinks")}
            </h2>
            <FooterLinksContent />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs font-bold text-white uppercase tracking-widest mb-4">
              {t("footer.sections.contactUs")}
            </h2>
            <FooterContactContent />
          </div>
        </div>

        <div className="md:hidden min-w-0">
          <div className="flex flex-col gap-5 pb-6 border-b border-white/10 mb-2">
            <a href="/" className="inline-flex items-center gap-2.5 no-underline w-fit">
              <span className="inline-flex items-center rounded-xl bg-white px-2.5 py-1.5">
                <img src={yuuLogo} alt={t("footer.brand.name")} className="h-8 w-auto" />
              </span>
            </a>
            <p className="text-sm text-slate-300 leading-relaxed">
              {t("footer.brand.tagline")}
            </p>
            <button
              type="button"
              onClick={() => setReviewOpen(true)}
              className="w-full min-h-[44px] px-5 bg-ys-brand text-white text-xs font-bold uppercase tracking-widest rounded-full border-none cursor-pointer hover:bg-ys-brand-dark transition-colors font-[inherit]"
            >
              {t("footer.brand.writeReview")}
            </button>
          </div>

          <FooterAccordion title={t("footer.sections.usefulLinks")}>
            <FooterLinksContent />
          </FooterAccordion>
          <FooterAccordion title={t("footer.sections.contactUs")}>
            <FooterContactContent />
          </FooterAccordion>
          <FooterAccordion title={t("footer.sections.newsletter")} defaultOpen>
            <div className="pt-1">
              <FooterNewsletter {...newsletterProps} />
            </div>
          </FooterAccordion>
        </div>
      </div>

      <div className="border-t border-white/10 bg-black/20">
        <div className="page-container py-4 text-center">
          <p className="text-xs text-slate-400">{t("footer.copyright")}</p>
        </div>
      </div>

      <ReviewModal isOpen={reviewOpen} onClose={() => setReviewOpen(false)} />
    </footer>
  );
}
