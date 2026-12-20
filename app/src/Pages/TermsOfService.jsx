import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import LegalPageLayout, { LegalDocument } from "./LegalPageLayout";

export default function TermsOfService() {
  const { t } = useTranslation("legal");
  const intro = useMemo(() => t("terms.intro", { returnObjects: true }), [t]);
  const sections = useMemo(() => t("terms.sections", { returnObjects: true }), [t]);
  const contact = useMemo(() => t("terms.contact", { returnObjects: true }), [t]);

  return (
    <LegalPageLayout breadcrumb={t("terms.breadcrumb")} title={t("terms.title")}>
      <LegalDocument intro={intro} sections={sections} contact={contact} />
    </LegalPageLayout>
  );
}
