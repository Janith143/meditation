"use client";

import { useLang } from "@/lib/i18n/LanguageProvider";

export default function BlessingFooter() {
  const { t } = useLang();
  return <p className="text-xs text-warm-gray">{t("home.footerBless")}</p>;
}
