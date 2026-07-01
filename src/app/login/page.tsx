"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { LogIn } from "lucide-react";
import Navbar from "@/components/Navbar";
import ZenBackground from "@/components/ZenBackground";
import PhoneInput from "@/components/PhoneInput";
import { useAuthStore } from "@/store/auth";
import { validatePhone } from "@/lib/phone-validation";
import { useLang } from "@/lib/i18n/LanguageProvider";

export default function LoginPage() {
  const { t } = useLang();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [needsPhone, setNeedsPhone] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuthStore();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (needsPhone && !validatePhone(phone)) {
      setError(t("login.errInvalidPhone"));
      setLoading(false);
      return;
    }

    const result = await login(identifier, password, needsPhone ? phone : undefined);
    if (result === true) {
      router.push("/");
      router.refresh();
    } else {
      if (result.needsPhone) {
        setNeedsPhone(true);
        setError(t("login.errNeedPhone"));
      } else {
        setError(t("login.errNoAccount"));
      }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <ZenBackground />

      <div className="flex-1 flex items-center justify-center px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="relative z-10 w-full max-w-md"
        >
          <div className="bg-white/70 backdrop-blur-sm rounded-2xl border border-sand/50 p-8 shadow-xl shadow-saffron/5 overflow-hidden">
            <AnimatePresence mode="wait">
                <motion.div
                  key="login-form"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <div className="text-center mb-8">
                    <div className="w-14 h-14 rounded-full bg-saffron/10 flex items-center justify-center mx-auto mb-4">
                      <LogIn size={24} className="text-saffron" />
                    </div>
                    <h1 className="font-serif text-2xl font-bold text-foreground lining-nums">
                      {t("login.title")}
                    </h1>
                    <p className="text-sm text-warm-gray mt-1">{t("login.sub")}</p>
                  </div>

                  {error && (
                    <div className="mb-6 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm text-center">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1.5">
                        {t("login.idLabel")}
                      </label>
                      <input
                        type="text"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        required
                        title={t("login.idLabel")}
                        className="w-full px-4 py-3 rounded-xl border border-sand bg-cream/50 text-foreground placeholder:text-warm-gray/50 text-sm transition-all duration-300"
                        placeholder={t("login.idPlaceholder")}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1.5">
                        {t("login.password")}
                      </label>
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        title={t("login.password")}
                        className="w-full px-4 py-3 rounded-xl border border-sand bg-cream/50 text-foreground placeholder:text-warm-gray/50 text-sm transition-all duration-300"
                        placeholder={t("login.passwordPlaceholder")}
                      />
                    </div>

                    {needsPhone && (
                      <div>
                        <div className="mb-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                          {t("login.firstTimeNote")}
                        </div>
                        <PhoneInput
                          label={t("login.registeredPhone")}
                          value={phone}
                          onChange={setPhone}
                          required
                        />
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      title={t("tt.signIn")}
                      className="w-full py-3 rounded-xl bg-saffron text-cream font-medium text-sm hover:bg-saffron-dark transition-all duration-500 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
                    >
                      {loading ? t("login.signingIn") : t("login.signIn")}
                    </button>
                  </form>

                  <div className="text-center mt-6 space-y-2">
                    <p className="text-sm text-warm-gray">
                      {t("login.newHere")}{" "}
                      <Link href="/register" title={t("tt.register")} className="text-saffron-dark font-medium hover:underline">
                        {t("login.createAccount")}
                      </Link>
                    </p>
                    <p className="text-sm text-warm-gray">
                      {t("login.needHelp")}{" "}
                      <span className="text-saffron-dark font-medium cursor-help" title="Call Admin at +94 11 222 3333">
                        {t("login.contactAdmin")}
                      </span>
                    </p>
                  </div>
                </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
