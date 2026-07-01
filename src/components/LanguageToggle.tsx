"use client";

import { Languages } from "lucide-react";
import { useLang } from "@/lib/i18n/LanguageProvider";

export default function LanguageToggle({ className = "" }: { className?: string }) {
  const { lang, toggle, t } = useLang();

  return (
    <button
      onClick={toggle}
      title={t("tt.lang")}
      aria-label={t("tt.lang")}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-saffron/30 text-saffron hover:bg-saffron/10 transition-all duration-300 ${className}`}
    >
      <Languages size={14} />
      {/* Show the language the user would switch TO */}
      {lang === "si" ? "English" : "සිංහල"}
    </button>
  );
}
