import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import LegalPageLayout, { LegalDocument } from "./LegalPageLayout";

export default function RefundPolicy() {
  const { t } = useTranslation("legal");
  const intro = useMemo(() => t("refund.intro", { returnObjects: true }), [t]);
  const sections = useMemo(() => t("refund.sections", { returnObjects: true }), [t]);
  const contact = useMemo(() => t("refund.contact", { returnObjects: true }), [t]);

  return (
    <LegalPageLayout breadcrumb={t("refund.breadcrumb")} title={t("refund.title")}>
      <LegalDocument intro={intro} sections={sections} contact={contact} />
    </LegalPageLayout>
  );
}
