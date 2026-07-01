"use client";

import { motion } from "framer-motion";
import { useLang } from "@/lib/i18n/LanguageProvider";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.15, duration: 0.8, ease: [0.4, 0, 0.2, 1] as [number, number, number, number] },
  }),
};

const reqKeys = ["10", "20", "30", "sewa"];

export default function CourseRequirements() {
  const { t } = useLang();
  const requirements = reqKeys.map((k) => ({
    course: t(`req.${k}.course`),
    prevCourses: t(`req.${k}.prev`),
    practicePeriod: t(`req.${k}.practice`),
    dailyPractice: t(`req.${k}.daily`),
    devotion: t(`req.${k}.devotion`),
    conduct: t(`req.${k}.conduct`),
    notes: t(`req.${k}.notes`),
  }));

  return (
    <section className="relative z-10 px-4 pb-20">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={fadeUp}
          custom={0}
          className="text-center mb-10"
        >
          <h2 className="font-serif text-3xl font-bold text-foreground mb-4">{t("req.title")}</h2>
          <p className="text-warm-gray max-w-2xl mx-auto">
            {t("req.sub")}
          </p>
        </motion.div>

        <div className="grid gap-8 max-w-4xl mx-auto">
          {requirements.map((req, i) => (
            <motion.div
              key={req.course}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
              variants={fadeUp}
              custom={i + 1}
              className="bg-white/80 backdrop-blur-md rounded-2xl border border-saffron/20 p-6 md:p-8 shadow-xl shadow-saffron/5 hover:border-saffron/40 transition-colors duration-300"
            >
              <h3 className="font-serif text-2xl md:text-3xl font-bold text-foreground mb-6 pb-4 border-b border-saffron/20 lining-nums">
                {req.course}
              </h3>
              
              <div className="grid md:grid-cols-2 gap-x-10 gap-y-6">
                <div>
                  <h4 className="font-medium text-saffron uppercase tracking-wider text-xs mb-2">
                    {t("req.minPrev")}
                  </h4>
                  <p className="text-sm text-foreground leading-relaxed">
                    {req.prevCourses}
                  </p>
                </div>

                <div>
                  <h4 className="font-medium text-saffron uppercase tracking-wider text-xs mb-2">
                    {t("req.practicePeriod")}
                  </h4>
                  <p className="text-sm text-foreground leading-relaxed">
                    {req.practicePeriod}
                  </p>
                </div>

                <div>
                  <h4 className="font-medium text-saffron uppercase tracking-wider text-xs mb-2">
                    {t("req.dailyPractice")}
                  </h4>
                  <p className="text-sm text-foreground leading-relaxed">
                    {req.dailyPractice}
                  </p>
                </div>

                <div>
                  <h4 className="font-medium text-saffron uppercase tracking-wider text-xs mb-2">
                    {t("req.devotion")}
                  </h4>
                  <p className="text-sm text-foreground leading-relaxed">
                    {req.devotion}
                  </p>
                </div>

                <div className="md:col-span-2">
                  <h4 className="font-medium text-saffron uppercase tracking-wider text-xs mb-2">
                    {t("req.conduct")}
                  </h4>
                  <p className="text-sm text-foreground leading-relaxed">
                    {req.conduct}
                  </p>
                </div>
              </div>

              {req.notes && (
                <div className="mt-6 bg-saffron/5 rounded-xl p-4 border border-saffron/10">
                  <h4 className="font-semibold text-saffron-dark uppercase tracking-widest text-[10px] mb-1">
                    {t("req.notes")}
                  </h4>
                  <p className="text-warm-gray text-xs leading-relaxed italic">
                    {req.notes}
                  </p>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
