import { useTranslation } from "react-i18next";
import Footer from "../components/Footer";

function LegalListItem({ item }) {
  if (typeof item === "string") {
    return <li className="text-sm text-gray-600 leading-relaxed">{item}</li>;
  }

  return (
    <li className="text-sm text-gray-600 leading-relaxed">
      <strong className="font-semibold text-gray-800">{item.label}</strong> {item.text}
    </li>
  );
}

export function LegalDocument({ intro = [], sections = [], contact }) {
  const introParagraphs = Array.isArray(intro) ? intro : [];
  const sectionList = Array.isArray(sections) ? sections : [];

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <div className="flex flex-col gap-3">
        {introParagraphs.map((paragraph) => (
          <p key={paragraph} className="text-sm text-gray-600 leading-relaxed">
            {paragraph}
          </p>
        ))}
      </div>

      {sectionList.map((section) => (
        <div key={section.title}>
          <h2 className="text-base font-bold text-gray-900 mb-2 sm:mb-3">{section.title}</h2>
          {section.intro && (
            <p className={`text-sm text-gray-600 leading-relaxed ${section.items ? "mb-3" : ""}`}>
              {section.intro}
            </p>
          )}
          {section.content && (
            <p className="text-sm text-gray-600 leading-relaxed">{section.content}</p>
          )}
          {section.items && (
            <ul className="list-disc pl-5 flex flex-col gap-1.5">
              {section.items.map((item) => (
                <LegalListItem key={typeof item === "string" ? item : item.label} item={item} />
              ))}
            </ul>
          )}
        </div>
      ))}

      {contact && (
        <div>
          <p className="text-sm font-semibold text-gray-900 mb-2">{contact.heading}</p>
          <p className="text-sm text-gray-600 leading-relaxed">{contact.company}</p>
          <p className="text-sm text-gray-600 leading-relaxed">
            {contact.emailLabel}{" "}
            <a href={`mailto:${contact.email}`} className="text-blue-500 hover:underline no-underline">
              {contact.email}
            </a>
          </p>
          <p className="text-sm text-gray-600 leading-relaxed">
            {contact.addressLabel} {contact.address}
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Shared legal-page shell matching Privacy Policy (breadcrumb, sidebar, content card).
 */
export default function LegalPageLayout({ breadcrumb, title, children }) {
  const { t } = useTranslation();

  return (
    <>
      <section className="page-container min-w-0 pt-8 sm:pt-10 lg:pt-12 pb-10 sm:pb-14 lg:pb-16">
        <nav
          aria-label="Breadcrumb"
          className="relative z-10 flex items-center gap-2 text-sm text-gray-500 mb-8 sm:mb-10 lg:mb-12 shrink-0"
        >
          <a href="/" className="hover:text-blue-500 no-underline text-gray-500 transition-colors">
            {t("common.main")}
          </a>
          <span className="text-gray-300" aria-hidden="true">›</span>
          <span className="text-gray-900 font-medium">{breadcrumb}</span>
        </nav>

        <div className="flex flex-col lg:flex-row gap-8 lg:gap-10 xl:gap-12 items-start min-w-0">
          <aside className="page-sidebar page-sidebar--wide w-full shrink-0 lg:!top-28 xl:!top-32">
            <nav className="pb-1 lg:pb-0">
              <span className="text-left text-sm px-3 py-2 rounded-full bg-blue-50 text-blue-500 font-semibold inline-block leading-snug">
                {title}
              </span>
            </nav>
          </aside>

          <div className="flex-1 min-w-0 w-full max-w-4xl lg:pt-1">
            <div className="rounded-2xl sm:rounded-3xl border border-gray-100 bg-white p-5 sm:p-6 lg:p-8 shadow-sm">
              <h1 className="text-lg font-bold text-gray-900 mb-4 sm:mb-5">{title}</h1>
              {children}
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
