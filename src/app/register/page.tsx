"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { UserPlus } from "lucide-react";
import Navbar from "@/components/Navbar";
import ZenBackground from "@/components/ZenBackground";
import PhoneInput from "@/components/PhoneInput";
import { useAuthStore } from "@/store/auth";
import { validatePhone } from "@/lib/phone-validation";
import { useLang } from "@/lib/i18n/LanguageProvider";

export default function RegisterPage() {
  const { t } = useLang();
  const [name, setName] = useState("");
  const [country, setCountry] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [idCardNumber, setIdCardNumber] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { register } = useAuthStore();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name.trim() || name.trim().length < 2) {
      setError(t("register.errName"));
      return;
    }
    if (!idCardNumber.trim()) {
      setError(t("register.errId"));
      return;
    }
    if (!country.trim()) {
      setError(t("register.errCountry"));
      return;
    }
    if (!address.trim()) {
      setError(t("register.errAddress"));
      return;
    }
    if (!validatePhone(phone)) {
      setError(t("register.errPhone"));
      return;
    }
    if (password.length < 8) {
      setError(t("register.errPassword"));
      return;
    }

    setLoading(true);
    const success = await register(name, country, address, idCardNumber, phone, password);
    if (success) {
      router.push("/");
      router.refresh();
    } else {
      setError(t("register.errFailed"));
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
          <div className="bg-white/70 backdrop-blur-sm rounded-2xl border border-sand/50 p-8 shadow-xl shadow-saffron/5">
            <div className="text-center mb-8">
              <div className="w-14 h-14 rounded-full bg-saffron/10 flex items-center justify-center mx-auto mb-4">
                <UserPlus size={24} className="text-saffron" />
              </div>
              <h1 className="font-serif text-2xl font-bold text-foreground lining-nums">{t("register.title")}</h1>
              <p className="text-sm text-warm-gray mt-1">{t("register.sub")}</p>
            </div>

            {error && (
              <div className="mb-6 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm text-center">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">{t("register.fullName")}</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  title={t("register.fullName")}
                  className="w-full px-4 py-3 rounded-xl border border-sand bg-cream/50 text-foreground placeholder:text-warm-gray/50 text-sm"
                  placeholder={t("register.fullNamePlaceholder")}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">{t("register.country")}</label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  required
                  title={t("register.country")}
                  className="w-full px-4 py-3 rounded-xl border border-sand bg-cream/50 text-foreground placeholder:text-warm-gray/50 text-sm"
                  placeholder={t("register.countryPlaceholder")}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">{t("register.address")}</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                  title={t("register.address")}
                  className="w-full px-4 py-3 rounded-xl border border-sand bg-cream/50 text-foreground placeholder:text-warm-gray/50 text-sm"
                  placeholder={t("register.addressPlaceholder")}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">{t("register.idLabel")}</label>
                <input
                  type="text"
                  value={idCardNumber}
                  onChange={(e) => setIdCardNumber(e.target.value)}
                  required
                  title={t("register.idLabel")}
                  className="w-full px-4 py-3 rounded-xl border border-sand bg-cream/50 text-foreground placeholder:text-warm-gray/50 text-sm"
                  placeholder={t("register.idPlaceholder")}
                />
              </div>

              <PhoneInput
                label={t("register.phone")}
                value={phone}
                onChange={setPhone}
                required
              />

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">{t("register.password")}</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  title={t("register.password")}
                  className="w-full px-4 py-3 rounded-xl border border-sand bg-cream/50 text-foreground placeholder:text-warm-gray/50 text-sm"
                  placeholder={t("register.passwordPlaceholder")}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                title={t("tt.register")}
                className="w-full py-3 rounded-xl bg-saffron text-cream font-medium text-sm hover:bg-saffron-dark transition-all duration-500 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
              >
                {loading ? t("register.creating") : t("register.create")}
              </button>
            </form>

            <div className="text-center mt-6 space-y-2">
              <p className="text-sm text-warm-gray">
                {t("register.haveAccount")}{" "}
                <Link href="/login" title={t("tt.signIn")} className="text-saffron-dark font-medium hover:underline">
                  {t("register.signIn")}
                </Link>
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
