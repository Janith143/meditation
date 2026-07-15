"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Send,
  User,
  HeartPulse,
  Users,
  Briefcase,
  ClipboardList,
  Check,
  AlertTriangle,
  Download,
  Calendar,
  BookOpen
} from "lucide-react";
import Navbar from "@/components/Navbar";
import ZenBackground from "@/components/ZenBackground";
import PhoneInput from "@/components/PhoneInput";
import { useAuthStore } from "@/store/auth";
import { validatePhone } from "@/lib/phone-validation";
import { computeEligibility } from "@/lib/eligibility";
import { useLang } from "@/lib/i18n/LanguageProvider";

interface CourseSchedule {
  id: string;
  courseType: string;
  centerName: string;
  startDate: string;
  endDate: string;
  capacity: number;
  enrolled: number;
}

const inputClass = "w-full px-4 py-3 rounded-xl border border-sand bg-cream/50 text-foreground placeholder:text-warm-gray/50 text-sm transition-all duration-300";
const labelClass = "block text-sm font-medium text-foreground mb-1.5";
const checkboxClass = "w-4 h-4 rounded border-sand text-saffron accent-saffron cursor-pointer";

function ApplyForm() {
  const { user, checkAuth } = useAuthStore();
  const { t } = useLang();
  const router = useRouter();
  const searchParams = useSearchParams();
  const targetUserId = searchParams.get("targetUserId");
  const studentNameParam = searchParams.get("studentName");
  const [pageIndex, setPageIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const [availableCourses, setAvailableCourses] = useState<CourseSchedule[]>([]);
  const [eligibleCourseTypes, setEligibleCourseTypes] = useState<string[]>([]);
  const [waitingPeriodActive, setWaitingPeriodActive] = useState(false);
  const [daysUntilEligible, setDaysUntilEligible] = useState(0);

  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [pdfDownloaded, setPdfDownloaded] = useState(false);
  const [maxDate, setMaxDate] = useState("");

  const [isNewSystemUser, setIsNewSystemUser] = useState(false);
  const [teachers, setTeachers] = useState<{ id: string; name: string }[]>([]);

  // Section: Course Selection
  const [selectedCourseId, setSelectedCourseId] = useState("");

  // Section: History (Manual overrides)
  const [manual10DayCount, setManual10DayCount] = useState("0");
  const [manual20DayCount, setManual20DayCount] = useState("0");
  const [manual30DayCount, setManual30DayCount] = useState("0");
  const [lastCourseEndDate, setLastCourseEndDate] = useState("");
  const [previousTeacherId, setPreviousTeacherId] = useState("");

  // Section: Personal Info
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("");
  const [nationality, setNationality] = useState("");
  const [passportOrNIC, setPassportOrNIC] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("Sri Lanka");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [educationLevel, setEducationLevel] = useState("");
  const [languagesSpoken, setLanguagesSpoken] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [pregnancyStatus, setPregnancyStatus] = useState("N/A");
  const [pregnancyMonths, setPregnancyMonths] = useState("");
  const [sinhalaProficiency, setSinhalaProficiency] = useState("NONE");

  // Section: Medical Info
  const [hasDiabetes, setHasDiabetes] = useState(false);
  const [hasHeartCondition, setHasHeartCondition] = useState(false);
  const [hasDepression, setHasDepression] = useState(false);
  const [hasAnxiety, setHasAnxiety] = useState(false);
  const [hasEpilepsy, setHasEpilepsy] = useState(false);
  const [hasAsthma, setHasAsthma] = useState(false);
  const [hasBackProblems, setHasBackProblems] = useState(false);
  const [hasHighBloodPressure, setHasHighBloodPressure] = useState(false);
  const [hasHepatitis, setHasHepatitis] = useState(false);
  const [hasTuberculosis, setHasTuberculosis] = useState(false);
  const [hasTyphoid, setHasTyphoid] = useState(false);
  const [hasOtherInfectious, setHasOtherInfectious] = useState(false);
  const [hasSchizophrenia, setHasSchizophrenia] = useState(false);
  const [usesDrugs, setUsesDrugs] = useState(false);
  const [drugDetails, setDrugDetails] = useState("");
  const [otherConditions, setOtherConditions] = useState("");
  const [currentMedications, setCurrentMedications] = useState("");
  const [dietaryRequirements, setDietaryRequirements] = useState("");

  // Section: Family Info
  const [maritalStatus, setMaritalStatus] = useState("");
  const [spouseName, setSpouseName] = useState("");
  const [dependentsCount, setDependentsCount] = useState("0");
  const [nextOfKinName, setNextOfKinName] = useState("");
  const [nextOfKinRelationship, setNextOfKinRelationship] = useState("");
  const [nextOfKinContact, setNextOfKinContact] = useState("");
  const [familyAware, setFamilyAware] = useState(false);
  const [familyHealthHistory, setFamilyHealthHistory] = useState("");
  const [familyInvolved, setFamilyInvolved] = useState(false);
  const [familyMemberName, setFamilyMemberName] = useState("");

  // Section: Occupational & Practice Info
  const [occupation, setOccupation] = useState("");
  const [employer, setEmployer] = useState("");
  const [employerContact, setEmployerContact] = useState("");
  const [reasonForAttending, setReasonForAttending] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  const [howHeardAboutUs, setHowHeardAboutUs] = useState("");
  const [dailyPractice, setDailyPractice] = useState(false);
  const [practiceHoursPerDay, setPracticeHoursPerDay] = useState("0");
  const [followsFivePrecepts, setFollowsFivePrecepts] = useState(false);
  const [practiceDetails, setPracticeDetails] = useState("");
  const [pastMeditationPractices, setPastMeditationPractices] = useState("");
  const [referredByPerson, setReferredByPerson] = useState("");
  const [disciplineDeclaration, setDisciplineDeclaration] = useState(false);
  const [finalInstructions, setFinalInstructions] = useState(false);

  useEffect(() => {
    checkAuth();
    setMaxDate(new Date().toISOString().split("T")[0]);
  }, [checkAuth]);

  useEffect(() => {
    if (!user && !useAuthStore.getState().loading) {
      router.push("/login");
    }
  }, [user, router]);

  useEffect(() => {
    if (user) {
      if (targetUserId && user.role === "ADMIN") {
        fetch(`/api/admin/users/${targetUserId}`)
          .then((res) => res.json())
          .then((data) => {
            if (data.user) {
              const target = data.user;
              let hasPersonalInfo = false;
              if (target.personalInfo) {
                try {
                  const pInfo = JSON.parse(target.personalInfo);
                  if (pInfo && Object.keys(pInfo).length > 0) {
                    hasPersonalInfo = true;
                    if (pInfo.firstName) setFirstName(pInfo.firstName);
                    if (pInfo.lastName) setLastName(pInfo.lastName);
                    if (pInfo.dateOfBirth) setDateOfBirth(pInfo.dateOfBirth);
                    if (pInfo.gender) setGender(pInfo.gender);
                    if (pInfo.educationLevel) setEducationLevel(pInfo.educationLevel);
                    if (pInfo.nationality) setNationality(pInfo.nationality);
                    if (pInfo.passportOrNIC) setPassportOrNIC(pInfo.passportOrNIC);
                    if (pInfo.address) setAddress(pInfo.address);
                    if (pInfo.city) setCity(pInfo.city);
                    if (pInfo.country) setCountry(pInfo.country);
                    if (pInfo.phoneNumber) setPhoneNumber(pInfo.phoneNumber);
                    if (pInfo.email) setEmail(pInfo.email);
                    if (pInfo.emergencyContact) setEmergencyContact(pInfo.emergencyContact);
                    if (pInfo.emergencyPhone) setEmergencyPhone(pInfo.emergencyPhone);
                    if (pInfo.pregnancyStatus) setPregnancyStatus(pInfo.pregnancyStatus);
                    if (pInfo.pregnancyMonths) setPregnancyMonths(pInfo.pregnancyMonths);
                    if (pInfo.sinhalaProficiency) setSinhalaProficiency(pInfo.sinhalaProficiency);
                    if (pInfo.languagesSpoken) setLanguagesSpoken(pInfo.languagesSpoken);
                  }
                } catch (e) {
                  console.error("Failed to parse target.personalInfo:", e);
                }
              }
              if (!hasPersonalInfo) {
                if (target.name && !firstName && !lastName) {
                  const parts = target.name.split(" ");
                  setFirstName(parts[0] || "");
                  setLastName(parts.slice(1).join(" ") || "");
                }
                if (target.phoneNumber && !phoneNumber) setPhoneNumber(target.phoneNumber);
                if (target.idPassportNumber && !passportOrNIC) setPassportOrNIC(target.idPassportNumber);
              }
            }
          })
          .catch(console.error);
      } else {
        let hasPersonalInfo = false;
        if (user.personalInfo) {
          try {
            const pInfo = JSON.parse(user.personalInfo);
            if (pInfo && Object.keys(pInfo).length > 0) {
              hasPersonalInfo = true;
              if (pInfo.firstName) setFirstName(pInfo.firstName);
              if (pInfo.lastName) setLastName(pInfo.lastName);
              if (pInfo.dateOfBirth) setDateOfBirth(pInfo.dateOfBirth);
              if (pInfo.gender) setGender(pInfo.gender);
              if (pInfo.educationLevel) setEducationLevel(pInfo.educationLevel);
              if (pInfo.nationality) setNationality(pInfo.nationality);
              if (pInfo.passportOrNIC) setPassportOrNIC(pInfo.passportOrNIC);
              if (pInfo.address) setAddress(pInfo.address);
              if (pInfo.city) setCity(pInfo.city);
              if (pInfo.country) setCountry(pInfo.country);
              if (pInfo.phoneNumber) setPhoneNumber(pInfo.phoneNumber);
              if (pInfo.email) setEmail(pInfo.email);
              if (pInfo.emergencyContact) setEmergencyContact(pInfo.emergencyContact);
              if (pInfo.emergencyPhone) setEmergencyPhone(pInfo.emergencyPhone);
              if (pInfo.pregnancyStatus) setPregnancyStatus(pInfo.pregnancyStatus);
              if (pInfo.pregnancyMonths) setPregnancyMonths(pInfo.pregnancyMonths);
              if (pInfo.sinhalaProficiency) setSinhalaProficiency(pInfo.sinhalaProficiency);
              if (pInfo.languagesSpoken) setLanguagesSpoken(pInfo.languagesSpoken);
            }
          } catch (e) {
            console.error("Failed to parse user.personalInfo:", e);
          }
        }

        if (!hasPersonalInfo) {
          if (user.name && !firstName && !lastName) {
            const parts = user.name.split(" ");
            setFirstName(parts[0] || "");
            setLastName(parts.slice(1).join(" ") || "");
          }
          if (user.phone && !phoneNumber) setPhoneNumber(user.phone);
          if (user.idPassportNumber && !passportOrNIC) setPassportOrNIC(user.idPassportNumber);
        }
      }

      fetch("/api/student/eligibility")
        .then((res) => res.json())
        .then((data) => {
          if (data.eligibleCourses) {
            setEligibleCourseTypes(data.eligibleCourses);
            setWaitingPeriodActive(data.waitingPeriodActive);
            setDaysUntilEligible(data.daysUntilEligible);
            if (data.lastCompletionDate === null) {
              setIsNewSystemUser(true);
            } else {
              setIsNewSystemUser(false);
              if (data.lastCompletionDate) {
                const formattedDate = data.lastCompletionDate.split("T")[0];
                setLastCourseEndDate(formattedDate);
              }
              if (data.completed10DayCount !== undefined) setManual10DayCount(data.completed10DayCount.toString());
              if (data.completed20DayCount !== undefined) setManual20DayCount(data.completed20DayCount.toString());
              if (data.completed30DayCount !== undefined) setManual30DayCount(data.completed30DayCount.toString());
            }
          }
        })
        .catch(console.error);

      fetch("/api/courses")
        .then((res) => res.json())
        .then((data) => {
          if (data.courses) setAvailableCourses(data.courses);
        })
        .catch(console.error);

      fetch("/api/teachers")
        .then((res) => res.json())
        .then((data) => {
          if (data.teachers) setTeachers(data.teachers);
        })
        .catch(console.error);
    }
  }, [user]);

  const isUnder18 = dateOfBirth ? Math.floor((new Date().getTime() - new Date(dateOfBirth).getTime()) / 3.15576e+10) < 18 : false;

  const getFilteredCourses = () => {
    let eligible: string[] = eligibleCourseTypes;
    if (isNewSystemUser) {
      // Use the shared rule engine so client and server can never disagree.
      eligible = computeEligibility({
        completed10DayCount: parseInt(manual10DayCount) || 0,
        completed20DayCount: parseInt(manual20DayCount) || 0,
        completed30DayCount: parseInt(manual30DayCount) || 0,
        lastCompletionDate: lastCourseEndDate ? new Date(lastCourseEndDate) : null,
      }).eligibleCourses;
    }
    return availableCourses.filter(c => eligible.includes(c.courseType));
  };

  const getPages = () => {
    if (isNewSystemUser) {
      return [
        { id: "history", icon: Calendar, label: t("apply.step.history") },
        { id: "course", icon: ClipboardList, label: t("apply.step.course") },
        { id: "identity", icon: User, label: t("apply.step.identity") },
        { id: "medical", icon: HeartPulse, label: t("apply.step.medical") },
        { id: "family", icon: Users, label: t("apply.step.family") },
        { id: "practice", icon: BookOpen, label: t("apply.step.practice") },
        { id: "summary", icon: ClipboardList, label: t("apply.step.summary") },
      ];
    }
    return [
      { id: "course", icon: ClipboardList, label: t("apply.step.course") },
      { id: "identity", icon: User, label: t("apply.step.identity") },
      { id: "medical", icon: HeartPulse, label: t("apply.step.medical") },
      { id: "history", icon: Calendar, label: t("apply.step.history") },
      { id: "family", icon: Users, label: t("apply.step.family") },
      { id: "practice", icon: BookOpen, label: t("apply.step.practice") },
      { id: "summary", icon: ClipboardList, label: t("apply.step.summary") },
    ];
  };

  const PAGES = getPages();
  const currentPageId = PAGES[pageIndex].id;

  const handleNextStep = () => {
    setSubmitError("");
    
    if (currentPageId === "history") {
      if (lastCourseEndDate && new Date(lastCourseEndDate) > new Date()) {
        setSubmitError(t("apply.err.futureDate"));
        return;
      }

      const count10 = parseInt(manual10DayCount) || 0;
      const count20 = parseInt(manual20DayCount) || 0;
      const count30 = parseInt(manual30DayCount) || 0;
      const hasCompletedCourses = !isNewSystemUser || (count10 + count20 + count30) > 0 || !!lastCourseEndDate;

      if (hasCompletedCourses && !previousTeacherId) {
        setSubmitError(t("apply.err.prevTeacher"));
        return;
      }
    } else if (currentPageId === "course") {
      if (!selectedCourseId) {
        setSubmitError(t("apply.err.selectCourse"));
        return;
      }
    } else if (currentPageId === "identity") {
      if (!firstName.trim() || !lastName.trim() || !dateOfBirth || !gender || !nationality || !passportOrNIC.trim() || !address.trim() || !city.trim() || !country.trim() || !phoneNumber.trim() || !email.trim() || !emergencyContact.trim() || !emergencyPhone.trim()) {
        setSubmitError(t("apply.err.fillFields"));
        return;
      }

      const age = dateOfBirth ? Math.floor((new Date().getTime() - new Date(dateOfBirth).getTime()) / 3.15576e+10) : 0;
      if (age < 18 || age > 80) {
        setSubmitError(t("apply.err.age"));
        return;
      }

      if (!validatePhone(phoneNumber)) {
        setSubmitError(t("apply.err.phone"));
        return;
      }
      if (!validatePhone(emergencyPhone)) {
        setSubmitError(t("apply.err.emergencyPhone"));
        return;
      }
    } else if (currentPageId === "family") {
      if (!nextOfKinName.trim() || !nextOfKinRelationship.trim() || !nextOfKinContact.trim()) {
        setSubmitError(t("apply.err.kin"));
        return;
      }
    } else if (currentPageId === "practice") {
      if (!disciplineDeclaration || !finalInstructions) {
        setSubmitError(t("apply.err.declarations"));
        return;
      }
    }
    
    setPageIndex(Math.min(PAGES.length - 1, pageIndex + 1));
  };

  const saveDraft = async () => {
    try {
      const selectedCourse = availableCourses.find(c => c.id === selectedCourseId);
      
      const payload = {
        id: applicationId || undefined,
        targetUserId: (targetUserId && user?.role === "ADMIN") ? targetUserId : undefined,
        courseId: selectedCourseId,
        courseType: selectedCourse?.courseType || "10-day",
        status: "DRAFT",
        personalInfo: {
          firstName, lastName, dateOfBirth, gender, educationLevel, nationality,
          passportOrNIC, address, city, country, phoneNumber, email,
          emergencyContact, emergencyPhone, pregnancyStatus, pregnancyMonths,
          sinhalaProficiency, languagesSpoken
        },
        medicalInfo: {
          hasDiabetes, hasHeartCondition, hasDepression, hasAnxiety, hasEpilepsy,
          hasAsthma, hasBackProblems, hasHighBloodPressure, hasHepatitis,
          hasTuberculosis, hasTyphoid, hasOtherInfectious, hasSchizophrenia,
          usesDrugs, drugDetails, otherConditions, currentMedications, dietaryRequirements
        },
        familyInfo: {
          maritalStatus, spouseName, dependentsCount, nextOfKinName,
          nextOfKinRelationship, nextOfKinContact, familyAware, familyHealthHistory,
          familyInvolved, familyMemberName
        },
        occupationalInfo: {
          occupation, employer, employerContact, reasonForAttending, specialRequests,
          howHeardAboutUs, dailyPractice, practiceHoursPerDay, followsFivePrecepts,
          practiceDetails, pastMeditationPractices, referredByPerson, disciplineDeclaration,
          finalInstructions
        },
        courseHistory: JSON.stringify([{
          manual10DayCount, manual20DayCount, manual30DayCount,
          lastCourseEndDate, previousTeacherId,
        }])
      };

      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        setApplicationId(data.application.id);
        return data.application.id;
      }
    } catch (e) {
      console.error(e);
    }
    return null;
  };

  const handleDownloadPdf = async () => {
    setSubmitting(true);
    setSubmitError("");
    
    const savedId = await saveDraft();
    if (savedId) {
      window.open(`/api/applications/${savedId}/pdf`, '_blank');
      setPdfDownloaded(true);
      await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: savedId, pdfDownloaded: true }),
      });
    } else {
      setSubmitError(t("apply.err.savePdf"));
    }

    setSubmitting(false);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setSubmitError("");

    const savedId = await saveDraft();
    if (!savedId) {
      setSubmitError(t("apply.err.submit"));
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: savedId,
          targetUserId: (targetUserId && user?.role === "ADMIN") ? targetUserId : undefined,
          status: "PENDING"
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setSubmitError(data.error || t("apply.err.submit"));
      } else {
        setSubmitSuccess(true);
      }
    } catch {
      setSubmitError(t("apply.err.network"));
    }

    setSubmitting(false);
  };

  if (!user) return null;

  if (submitSuccess) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <ZenBackground />
        <div className="flex-1 flex items-center justify-center px-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative z-10 bg-white/70 backdrop-blur-sm rounded-2xl border border-saffron/20 p-12 text-center max-w-lg"
          >
            <div className="w-16 h-16 rounded-full bg-saffron/20 flex items-center justify-center mx-auto mb-6">
              <Check size={32} className="text-saffron" />
            </div>
            <h2 className="font-serif text-2xl font-bold text-foreground mb-3 lining-nums">{t("apply.successTitle")}</h2>
            <p className="text-warm-gray mb-2">
              {t("apply.successBody")}
            </p>
            <p className="text-sm text-saffron-dark mb-8">{t("apply.successSms")}</p>
            <button
              onClick={() => router.push("/dashboard")}
              title={t("tt.dashboard")}
              className="px-8 py-3 rounded-xl bg-saffron text-cream font-medium text-sm hover:bg-saffron-dark transition-all duration-500"
            >
              {t("apply.successGoDash")}
            </button>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <ZenBackground />

      <div className="flex-1 relative z-10 max-w-3xl mx-auto w-full px-4 py-8">
        {user?.role === "ADMIN" && targetUserId && (
          <div className="mb-6 p-4 rounded-2xl bg-purple-50 border border-purple-200 text-purple-900 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <User size={20} className="text-purple-600 flex-shrink-0" />
              <div>
                <span className="font-semibold text-sm block">Admin Full Access Mode</span>
                <span className="text-xs text-purple-700">Submitting and editing application on behalf of: <strong className="font-semibold">{studentNameParam || targetUserId}</strong></span>
              </div>
            </div>
          </div>
        )}

        {/* Progress Steps */}
        <div className="flex flex-nowrap items-center justify-start sm:justify-center gap-0.5 mb-8 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden w-full px-1">
          {PAGES.map((p, i) => {
            const Icon = p.icon;
            return (
              <div key={p.id} className="flex items-center shrink-0">
                <button
                  onClick={() => i < pageIndex ? setPageIndex(i) : null}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] sm:text-xs font-medium transition-all duration-500 shrink-0 ${
                    i === pageIndex
                      ? "bg-saffron text-cream"
                      : i < pageIndex
                        ? "bg-saffron/20 text-saffron-dark cursor-pointer"
                        : "bg-sand/30 text-warm-gray cursor-not-allowed"
                  }`}
                >
                  <Icon size={13} />
                  <span className="hidden sm:inline">{p.label}</span>
                </button>
                {i < PAGES.length - 1 && (
                  <div className={`w-2 sm:w-3 h-px mx-0.5 shrink-0 ${i < pageIndex ? "bg-saffron" : "bg-sand"}`} />
                )}
              </div>
            );
          })}
        </div>

        {/* Form Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPageId}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
            className="bg-white/70 backdrop-blur-sm rounded-2xl border border-sand/50 p-6 sm:p-8 shadow-lg shadow-saffron/5"
          >
            {/* HISTORY PAGE */}
            {currentPageId === "history" && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-serif text-xl font-bold text-foreground mb-1 lining-nums">{t("apply.history.title")}</h2>
                  <p className="text-sm text-warm-gray">
                    {isNewSystemUser
                      ? t("apply.history.subNew")
                      : t("apply.history.subReturning")}
                  </p>
                </div>

                {isNewSystemUser && (
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label className={labelClass}>{t("apply.history.c10")}</label>
                      <input type="number" value={manual10DayCount} onChange={(e) => setManual10DayCount(e.target.value)} className={inputClass} min="0" />
                    </div>
                    <div>
                      <label className={labelClass}>{t("apply.history.c20")}</label>
                      <input type="number" value={manual20DayCount} onChange={(e) => setManual20DayCount(e.target.value)} className={inputClass} min="0" />
                    </div>
                    <div>
                      <label className={labelClass}>{t("apply.history.c30")}</label>
                      <input type="number" value={manual30DayCount} onChange={(e) => setManual30DayCount(e.target.value)} className={inputClass} min="0" />
                    </div>
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>{t("apply.history.lastEnd")}</label>
                    <input type="date" value={lastCourseEndDate} onChange={(e) => setLastCourseEndDate(e.target.value)} max={maxDate} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>{t("apply.history.prevTeacher")}</label>
                    <select value={previousTeacherId} onChange={(e) => setPreviousTeacherId(e.target.value)} className={inputClass}>
                      <option value="">{t("common.select")}</option>
                      {teachers.map(tc => <option key={tc.id} value={tc.id}>{tc.name}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* COURSE PAGE */}
            {currentPageId === "course" && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-serif text-xl font-bold text-foreground mb-1 lining-nums">{t("apply.course.title")}</h2>
                  <p className="text-sm text-warm-gray">{t("apply.course.sub")}</p>
                </div>

                {!isNewSystemUser && waitingPeriodActive && (
                  <div className="bg-orange-50 border border-orange-200 rounded-xl p-5 text-center mb-6">
                    <AlertTriangle className="mx-auto text-orange-500 mb-3" size={32} />
                    <h3 className="font-medium text-orange-800 mb-2">{t("apply.course.waitingTitle")}</h3>
                    <p className="text-sm text-orange-700">
                      {t("apply.course.waitingBody", { days: daysUntilEligible })}
                    </p>
                  </div>
                )}

                {getFilteredCourses().length === 0 ? (
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 text-center">
                    <h3 className="font-medium text-blue-800 mb-2">{t("apply.course.noneTitle")}</h3>
                    <p className="text-sm text-blue-700">
                      {t("apply.course.noneBody")}
                    </p>
                  </div>
                ) : (
                  <div>
                    <label className={labelClass}>{t("apply.course.selectLabel")}</label>
                    <select value={selectedCourseId} onChange={(e) => setSelectedCourseId(e.target.value)} title={t("tt.selectCourse")} className={inputClass}>
                      <option value="">{t("apply.course.selectPlaceholder")}</option>
                      {getFilteredCourses().map((c) => (
                        <option key={c.id} value={c.id}>
                          {t(`course.${c.courseType}`)} @ {c.centerName} ({c.startDate} → {c.endDate}) — {t("apply.course.spotsLeft", { spots: c.capacity - c.enrolled })}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* IDENTITY PAGE */}
            {currentPageId === "identity" && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-serif text-xl font-bold text-foreground mb-1 lining-nums">{t("apply.identity.title")}</h2>
                  <p className="text-sm text-warm-gray">{t("apply.identity.sub")}</p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>{t("apply.identity.firstName")}</label>
                    <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputClass} placeholder={t("apply.identity.firstNamePlaceholder")} />
                  </div>
                  <div>
                    <label className={labelClass}>{t("apply.identity.lastName")}</label>
                    <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputClass} placeholder={t("apply.identity.lastNamePlaceholder")} />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>{t("apply.identity.dob")}</label>
                    <div className="flex gap-2">
                      <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} max={maxDate} className={inputClass} />
                      {dateOfBirth && (
                        <div className={`flex items-center px-4 rounded-xl border text-sm whitespace-nowrap ${isUnder18 ? 'bg-red-50 border-red-200 text-red-600' : 'border-sand bg-cream/50 text-warm-gray'}`}>
                          {t("apply.identity.yrs", { age: Math.floor((new Date().getTime() - new Date(dateOfBirth).getTime()) / 3.15576e+10) })}
                        </div>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>{t("apply.identity.gender")}</label>
                    <select value={gender} onChange={(e) => setGender(e.target.value)} className={inputClass}>
                      <option value="">{t("common.select")}</option>
                      <option value="Male">{t("apply.identity.male")}</option>
                      <option value="Female">{t("apply.identity.female")}</option>
                      <option value="Other">{t("apply.identity.otherGender")}</option>
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>{t("apply.identity.nationality")}</label>
                    <input type="text" value={nationality} onChange={(e) => setNationality(e.target.value)} className={inputClass} placeholder={t("apply.identity.nationalityPlaceholder")} />
                  </div>
                  <div>
                    <label className={labelClass}>{t("apply.identity.idNumber")}</label>
                    <input type="text" value={passportOrNIC} onChange={(e) => setPassportOrNIC(e.target.value)} className={inputClass} placeholder={t("apply.identity.idPlaceholder")} />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>{t("apply.identity.address")}</label>
                  <textarea value={address} onChange={(e) => setAddress(e.target.value)} className={inputClass + " resize-none"} rows={2} placeholder={t("apply.identity.addressPlaceholder")} />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>{t("apply.identity.city")}</label>
                    <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className={inputClass} placeholder={t("apply.identity.cityPlaceholder")} />
                  </div>
                  <div>
                    <label className={labelClass}>{t("apply.identity.country")}</label>
                    <input type="text" value={country} onChange={(e) => setCountry(e.target.value)} className={inputClass} />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <PhoneInput
                    label={t("apply.identity.phone")}
                    value={phoneNumber}
                    onChange={setPhoneNumber}
                    required
                  />
                  <div>
                    <label className={labelClass}>{t("apply.identity.email")}</label>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} placeholder={t("apply.identity.emailPlaceholder")} />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>{t("apply.identity.languages")}</label>
                    <input type="text" value={languagesSpoken} onChange={(e) => setLanguagesSpoken(e.target.value)} className={inputClass} placeholder={t("apply.identity.languagesPlaceholder")} />
                  </div>
                  <div>
                    <label className={labelClass}>{t("apply.identity.education")}</label>
                    <select value={educationLevel} onChange={(e) => setEducationLevel(e.target.value)} className={inputClass}>
                      <option value="">{t("common.select")}</option>
                      <option value="O/L">{t("edu.O/L")}</option>
                      <option value="A/L">{t("edu.A/L")}</option>
                      <option value="Undergraduate">{t("edu.Undergraduate")}</option>
                      <option value="Completed degree">{t("edu.Completed degree")}</option>
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>{t("apply.identity.emergencyName")}</label>
                    <input type="text" value={emergencyContact} onChange={(e) => setEmergencyContact(e.target.value)} className={inputClass} placeholder={t("apply.identity.emergencyNamePlaceholder")} />
                  </div>
                  <PhoneInput
                    label={t("apply.identity.emergencyPhone")}
                    value={emergencyPhone}
                    onChange={setEmergencyPhone}
                    required
                  />
                </div>

                {gender === "Female" && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>{t("apply.identity.pregnancyStatus")}</label>
                      <select value={pregnancyStatus} onChange={(e) => setPregnancyStatus(e.target.value)} className={inputClass}>
                        <option value="N/A">{t("apply.identity.pregNA")}</option>
                        <option value="Not Pregnant">{t("apply.identity.pregNot")}</option>
                        <option value="Pregnant">{t("apply.identity.pregYes")}</option>
                      </select>
                    </div>
                    {pregnancyStatus === "Pregnant" && (
                      <div>
                        <label className={labelClass}>{t("apply.identity.pregMonths")}</label>
                        <input type="text" value={pregnancyMonths} onChange={(e) => setPregnancyMonths(e.target.value)} className={inputClass} placeholder={t("apply.identity.pregMonthsPlaceholder")} />
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className={labelClass}>{t("apply.identity.sinhala")}</label>
                  <select value={sinhalaProficiency} onChange={(e) => setSinhalaProficiency(e.target.value)} className={inputClass}>
                    <option value="NONE">{t("apply.sinhala.NONE")}</option>
                    <option value="BASIC">{t("apply.sinhala.BASIC")}</option>
                    <option value="CONVERSATIONAL">{t("apply.sinhala.CONVERSATIONAL")}</option>
                    <option value="FLUENT">{t("apply.sinhala.FLUENT")}</option>
                  </select>
                </div>
              </div>
            )}

            {/* MEDICAL INFO PAGE */}
            {currentPageId === "medical" && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-serif text-xl font-bold text-foreground mb-1 lining-nums">{t("apply.medical.title")}</h2>
                  <p className="text-sm text-warm-gray">{t("apply.medical.sub")}</p>
                </div>

                <div className="bg-cream-dark/50 rounded-xl p-5">
                  <h3 className="text-sm font-medium text-foreground mb-4">{t("apply.medical.physical")}</h3>
                  <div className="grid sm:grid-cols-2 gap-3 mb-6">
                    {[
                      { key: "apply.medical.diabetes", state: hasDiabetes, setter: setHasDiabetes },
                      { key: "apply.medical.heart", state: hasHeartCondition, setter: setHasHeartCondition },
                      { key: "apply.medical.epilepsy", state: hasEpilepsy, setter: setHasEpilepsy },
                      { key: "apply.medical.asthma", state: hasAsthma, setter: setHasAsthma },
                      { key: "apply.medical.back", state: hasBackProblems, setter: setHasBackProblems },
                      { key: "apply.medical.bp", state: hasHighBloodPressure, setter: setHasHighBloodPressure },
                      { key: "apply.medical.hepatitis", state: hasHepatitis, setter: setHasHepatitis },
                      { key: "apply.medical.tb", state: hasTuberculosis, setter: setHasTuberculosis },
                      { key: "apply.medical.typhoid", state: hasTyphoid, setter: setHasTyphoid },
                      { key: "apply.medical.otherInfectious", state: hasOtherInfectious, setter: setHasOtherInfectious },
                    ].map((item) => (
                      <label key={item.key} className="flex items-center gap-3 cursor-pointer p-2 rounded-lg hover:bg-white/50 transition-colors">
                        <input type="checkbox" checked={item.state} onChange={(e) => item.setter(e.target.checked)} className={checkboxClass} />
                        <span className="text-sm text-foreground">{t(item.key)}</span>
                      </label>
                    ))}
                  </div>

                  <h3 className="text-sm font-medium text-foreground mb-4 border-t border-sand/50 pt-4">{t("apply.medical.mental")}</h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {[
                      { key: "apply.medical.depression", state: hasDepression, setter: setHasDepression },
                      { key: "apply.medical.anxiety", state: hasAnxiety, setter: setHasAnxiety },
                      { key: "apply.medical.schizophrenia", state: hasSchizophrenia, setter: setHasSchizophrenia },
                    ].map((item) => (
                      <label key={item.key} className="flex items-center gap-3 cursor-pointer p-2 rounded-lg hover:bg-white/50 transition-colors">
                        <input type="checkbox" checked={item.state} onChange={(e) => item.setter(e.target.checked)} className={checkboxClass} />
                        <span className="text-sm text-foreground">{t(item.key)}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="bg-cream-dark/50 rounded-xl p-5 border border-sand/50">
                  <label className="flex items-center gap-3 cursor-pointer mb-3">
                    <input type="checkbox" checked={usesDrugs} onChange={(e) => setUsesDrugs(e.target.checked)} className={checkboxClass} />
                    <span className="text-sm font-medium text-foreground">{t("apply.medical.drugsQ")}</span>
                  </label>
                  {usesDrugs && (
                    <div className="mt-4">
                      <label className={labelClass}>{t("apply.medical.drugsDetails")}</label>
                      <textarea value={drugDetails} onChange={(e) => setDrugDetails(e.target.value)} className={inputClass + " resize-none"} rows={2} placeholder={t("apply.medical.drugsPlaceholder")} />
                    </div>
                  )}
                </div>

                <div>
                  <label className={labelClass}>{t("apply.medical.otherConditions")}</label>
                  <textarea value={otherConditions} onChange={(e) => setOtherConditions(e.target.value)} className={inputClass + " resize-none"} rows={2} placeholder={t("apply.medical.otherPlaceholder")} />
                </div>

                <div>
                  <label className={labelClass}>{t("apply.medical.medications")}</label>
                  <textarea value={currentMedications} onChange={(e) => setCurrentMedications(e.target.value)} className={inputClass + " resize-none"} rows={2} placeholder={t("apply.medical.medicationsPlaceholder")} />
                </div>

                <div>
                  <label className={labelClass}>{t("apply.medical.dietary")}</label>
                  <input type="text" value={dietaryRequirements} onChange={(e) => setDietaryRequirements(e.target.value)} className={inputClass} placeholder={t("apply.medical.dietaryPlaceholder")} />
                </div>
              </div>
            )}

            {/* FAMILY INFO PAGE */}
            {currentPageId === "family" && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-serif text-xl font-bold text-foreground mb-1 lining-nums">{t("apply.family.title")}</h2>
                  <p className="text-sm text-warm-gray">{t("apply.family.sub")}</p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>{t("apply.family.marital")}</label>
                    <select value={maritalStatus} onChange={(e) => setMaritalStatus(e.target.value)} className={inputClass}>
                      <option value="">{t("common.select")}</option>
                      <option value="Single">{t("apply.family.single")}</option>
                      <option value="Married">{t("apply.family.married")}</option>
                      <option value="Divorced">{t("apply.family.divorced")}</option>
                      <option value="Widowed">{t("apply.family.widowed")}</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>{t("apply.family.dependents")}</label>
                    <input type="number" value={dependentsCount} onChange={(e) => setDependentsCount(e.target.value)} className={inputClass} min="0" />
                  </div>
                </div>

                {maritalStatus === "Married" && (
                  <div>
                    <label className={labelClass}>{t("apply.family.spouse")}</label>
                    <input type="text" value={spouseName} onChange={(e) => setSpouseName(e.target.value)} className={inputClass} placeholder={t("apply.family.spousePlaceholder")} />
                  </div>
                )}

                <div className="bg-cream-dark/50 rounded-xl p-5">
                  <h3 className="text-sm font-medium text-foreground mb-4">{t("apply.family.kinDetails")}</h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>{t("apply.family.kinName")}</label>
                      <input type="text" value={nextOfKinName} onChange={(e) => setNextOfKinName(e.target.value)} className={inputClass} placeholder={t("apply.family.kinNamePlaceholder")} />
                    </div>
                    <div>
                      <label className={labelClass}>{t("apply.family.kinRelationship")}</label>
                      <input type="text" value={nextOfKinRelationship} onChange={(e) => setNextOfKinRelationship(e.target.value)} className={inputClass} placeholder={t("apply.family.kinRelationshipPlaceholder")} />
                    </div>
                  </div>
                  <div className="mt-4">
                    <label className={labelClass}>{t("apply.family.kinContact")}</label>
                    <input type="text" value={nextOfKinContact} onChange={(e) => setNextOfKinContact(e.target.value)} className={inputClass} placeholder="+94..." />
                  </div>
                </div>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={familyAware} onChange={(e) => setFamilyAware(e.target.checked)} className={checkboxClass} />
                  <span className="text-sm text-foreground">{t("apply.family.aware")}</span>
                </label>

                <div>
                  <label className={labelClass}>{t("apply.family.health")}</label>
                  <textarea value={familyHealthHistory} onChange={(e) => setFamilyHealthHistory(e.target.value)} className={inputClass + " resize-none"} rows={2} placeholder={t("apply.family.healthPlaceholder")} />
                </div>

                <div className="bg-saffron/5 rounded-xl p-5 border border-saffron/10">
                  <label className="flex items-center gap-3 cursor-pointer mb-3">
                    <input type="checkbox" checked={familyInvolved} onChange={(e) => setFamilyInvolved(e.target.checked)} className={checkboxClass} />
                    <span className="text-sm font-medium text-foreground">{t("apply.family.involvedQ")}</span>
                  </label>
                  {familyInvolved && (
                    <div>
                      <label className={labelClass}>{t("apply.family.memberName")}</label>
                      <input type="text" value={familyMemberName} onChange={(e) => setFamilyMemberName(e.target.value)} className={inputClass} placeholder={t("apply.family.memberNamePlaceholder")} />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* OCCUPATIONAL & PRACTICE PAGE */}
            {currentPageId === "practice" && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-serif text-xl font-bold text-foreground mb-1 lining-nums">{t("apply.practice.title")}</h2>
                  <p className="text-sm text-warm-gray">{t("apply.practice.sub")}</p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>{t("apply.practice.occupation")}</label>
                    <input type="text" value={occupation} onChange={(e) => setOccupation(e.target.value)} className={inputClass} placeholder={t("apply.practice.occupationPlaceholder")} />
                  </div>
                  <div>
                    <label className={labelClass}>{t("apply.practice.employer")}</label>
                    <input type="text" value={employer} onChange={(e) => setEmployer(e.target.value)} className={inputClass} placeholder={t("apply.practice.employerPlaceholder")} />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>{t("apply.practice.employerContact")}</label>
                  <input type="text" value={employerContact} onChange={(e) => setEmployerContact(e.target.value)} className={inputClass} placeholder={t("apply.practice.employerContactPlaceholder")} />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>{t("apply.practice.reason")}</label>
                    <textarea value={reasonForAttending} onChange={(e) => setReasonForAttending(e.target.value)} className={inputClass + " resize-none"} rows={2} placeholder={t("apply.practice.reasonPlaceholder")} />
                  </div>
                  <div>
                    <label className={labelClass}>{t("apply.practice.special")}</label>
                    <textarea value={specialRequests} onChange={(e) => setSpecialRequests(e.target.value)} className={inputClass + " resize-none"} rows={2} placeholder={t("apply.practice.specialPlaceholder")} />
                  </div>
                </div>

                <div className="bg-cream-dark/50 rounded-xl p-5 border border-sand/50">
                  <h3 className="text-sm font-medium text-foreground mb-4">{t("apply.practice.meditation")}</h3>

                  <label className="flex items-center gap-3 cursor-pointer mb-3">
                    <input type="checkbox" checked={dailyPractice} onChange={(e) => setDailyPractice(e.target.checked)} className={checkboxClass} />
                    <span className="text-sm font-medium text-foreground">{t("apply.practice.dailyQ")}</span>
                  </label>

                  {dailyPractice && (
                    <div className="mb-4">
                      <label className={labelClass}>{t("apply.practice.hours")}</label>
                      <input type="number" value={practiceHoursPerDay} onChange={(e) => setPracticeHoursPerDay(e.target.value)} className={inputClass} min="0" step="0.5" />
                    </div>
                  )}

                  <label className="flex items-center gap-3 cursor-pointer mb-4">
                    <input type="checkbox" checked={followsFivePrecepts} onChange={(e) => setFollowsFivePrecepts(e.target.checked)} className={checkboxClass} />
                    <span className="text-sm font-medium text-foreground">{t("apply.practice.preceptsQ")}</span>
                  </label>

                  <div className="grid gap-4">
                    <div>
                      <label className={labelClass}>{t("apply.practice.details")}</label>
                      <textarea value={practiceDetails} onChange={(e) => setPracticeDetails(e.target.value)} className={inputClass + " resize-none"} rows={2} placeholder={t("apply.practice.detailsPlaceholder")} />
                    </div>
                    <div>
                      <label className={labelClass}>{t("apply.practice.past")}</label>
                      <textarea value={pastMeditationPractices} onChange={(e) => setPastMeditationPractices(e.target.value)} className={inputClass + " resize-none"} rows={2} placeholder={t("apply.practice.pastPlaceholder")} />
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>{t("apply.practice.referredBy")}</label>
                    <input type="text" value={referredByPerson} onChange={(e) => setReferredByPerson(e.target.value)} className={inputClass} placeholder={t("apply.practice.referredByPlaceholder")} />
                  </div>
                  <div>
                    <label className={labelClass}>{t("apply.practice.howHeard")}</label>
                    <input type="text" value={howHeardAboutUs} onChange={(e) => setHowHeardAboutUs(e.target.value)} className={inputClass} placeholder={t("apply.practice.howHeardPlaceholder")} />
                  </div>
                </div>

                <div className="bg-saffron/5 rounded-xl p-5 border border-saffron/10 space-y-4">
                  <h3 className="font-serif text-base font-semibold text-foreground">{t("apply.practice.declarations")}</h3>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={disciplineDeclaration}
                      onChange={(e) => setDisciplineDeclaration(e.target.checked)}
                      className={checkboxClass}
                    />
                    <span className="text-sm text-foreground">{t("apply.practice.decl1")}</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={finalInstructions}
                      onChange={(e) => setFinalInstructions(e.target.checked)}
                      className={checkboxClass}
                    />
                    <span className="text-sm text-foreground">{t("apply.practice.decl2")}</span>
                  </label>
                </div>
              </div>
            )}

            {/* SUMMARY PAGE */}
            {currentPageId === "summary" && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-serif text-xl font-bold text-foreground mb-1 lining-nums">{t("apply.summary.title")}</h2>
                  <p className="text-sm text-warm-gray">{t("apply.summary.sub")}</p>
                </div>

                <div className="bg-cream-dark/50 rounded-xl p-5">
                  <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                    <p><span className="text-warm-gray">{t("apply.summary.name")}</span> <span className="font-medium text-foreground">{firstName} {lastName}</span></p>
                    <p><span className="text-warm-gray">{t("apply.summary.id")}</span> <span className="font-medium text-foreground">{passportOrNIC}</span></p>
                    <p><span className="text-warm-gray">{t("apply.summary.course")}</span> <span className="font-medium text-foreground">
                      {(() => { const c = availableCourses.find(c => c.id === selectedCourseId); return c ? t(`course.${c.courseType}`) : t("apply.summary.notSelected"); })()}
                    </span></p>
                    <p><span className="text-warm-gray">{t("apply.summary.phone")}</span> <span className="font-medium text-foreground">{phoneNumber}</span></p>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <button
                    onClick={handleDownloadPdf}
                    title={t("tt.downloadPdf")}
                    className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl border-2 border-saffron text-saffron font-medium hover:bg-saffron/5 transition-all duration-300 w-full"
                  >
                    <Download size={18} />
                    {t("apply.summary.downloadPdf")}
                  </button>
                  <p className="text-xs text-center text-warm-gray">{t("apply.summary.downloadHint")}</p>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Global Error Display */}
        {submitError && (
          <div className="mt-6 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3">
            <AlertTriangle size={18} className="text-red-500 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-red-700">{submitError}</p>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between mt-6">
          <button
            onClick={() => setPageIndex(Math.max(0, pageIndex - 1))}
            disabled={pageIndex === 0}
            title={t("tt.previous")}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-sand text-warm-gray text-sm font-medium hover:bg-white/50 transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronLeft size={16} />
            {t("common.previous")}
          </button>

          {pageIndex < PAGES.length - 1 ? (
            <button
              onClick={handleNextStep}
              title={t("tt.next")}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-saffron text-cream text-sm font-medium hover:bg-saffron-dark transition-all duration-300 disabled:opacity-50"
            >
              {t("common.next")}
              <ChevronRight size={16} />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={submitting || !pdfDownloaded}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-monk-red text-cream text-sm font-medium hover:bg-red-800 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              title={!pdfDownloaded ? t("apply.submitTooltipPdf") : t("tt.submit")}
            >
              <Send size={16} />
              {submitting ? t("apply.submitting") : t("apply.submit")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ApplyPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-cream flex items-center justify-center"><div className="w-8 h-8 border-2 border-saffron/30 border-t-saffron rounded-full animate-spin" /></div>}>
      <ApplyForm />
    </Suspense>
  );
}
