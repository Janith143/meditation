"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  ChevronDown,
  ChevronUp,
  Check,
  X,
  BarChart3,
  Send,
  Lock,
  Unlock,
  Search,
  Plus,
  UserPlus,
  Shield,
  ExternalLink,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import ZenBackground from "@/components/ZenBackground";
import StudentDashboard from "@/components/StudentDashboard";
import { useAuthStore } from "@/store/auth";
import { useLang } from "@/lib/i18n/LanguageProvider";
import { isDirectlyApprovedCourse } from "@/lib/direct-approval-check";

interface AppUser {
  name: string;
  email: string;
  phone: string;
}

interface Application {
  id: string;
  userId: string;
  courseType: string;
  centerName: string;
  status: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  nationality: string;
  phoneNumber: string;
  email: string;
  passportOrNIC?: string;
  idPassportNumber?: string;
  address?: string;
  city?: string;
  country?: string;
  civilStatus: string;
  educationLevel: string;
  languagesSpoken: string;
  emergencyContact: string;
  emergencyPhone: string;
  pregnancyStatus: string;
  pregnancyMonths: string;
  sinhalaProficiency: string;
  hasDiabetes: boolean;
  hasHeartCondition: boolean;
  hasDepression: boolean;
  hasAnxiety: boolean;
  hasEpilepsy: boolean;
  hasAsthma: boolean;
  hasBackProblems: boolean;
  hasHighBloodPressure: boolean;
  hasHepatitis: boolean;
  hasTuberculosis: boolean;
  hasTyphoid: boolean;
  hasOtherInfectious: boolean;
  hasSchizophrenia: boolean;
  usesDrugs: boolean;
  drugDetails: string;
  otherConditions: string;
  currentMedications: string;
  dietaryRequirements: string;
  
  maritalStatus: string;
  spouseName: string;
  dependentsCount: string;
  nextOfKinName: string;
  nextOfKinRelationship: string;
  nextOfKinContact: string;
  familyAware: boolean;
  familyHealthHistory: string;
  familyInvolved?: boolean;
  familyMemberName?: string;

  occupation: string;
  employer: string;
  employerContact: string;
  howHeardAboutUs?: string;
  reasonForAttending: string;
  specialRequests: string;
  dailyPractice: boolean;
  practiceHoursPerDay: string;
  followsFivePrecepts: boolean;
  practiceDetails: string;
  pastMeditationPractices: string;
  referredByPerson: string;
  disciplineDeclaration: boolean;
  finalInstructions: boolean;
  
  assistantTeacherRemarks: string;
  regionalCoordinatorRemarks: string;
  createdAt: string;
  selectedTeacherId?: string;
  courseHistory: string;
  user: AppUser;
  previousTeacherId?: string;
  newTeacherId?: string;
  areaTeacherId?: string;
  currentReviewStage?: string;
  isCompleted: boolean;
}

interface Stats {
  totalStudents: number;
  totalApplications: number;
  pendingApplications: number;
  approvedApplications: number;
  rejectedApplications: number;
}

export default function DashboardPage() {
  const { user, checkAuth } = useAuthStore();
  const { t } = useLang();
  const router = useRouter();
  const [applications, setApplications] = useState<Application[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedApp, setExpandedApp] = useState<string | null>(null);
  const [filter, setFilter] = useState("ALL");
  const [rejectionModal, setRejectionModal] = useState<string | null>(null);
  const [remarks, setRemarks] = useState("");
  const [processing, setProcessing] = useState(false);

  const [teachers, setTeachers] = useState<{ id: string; name: string }[]>([]);
  const [assignments, setAssignments] = useState<Record<string, { prev: string; new: string; area: string }>>({});
  const [assignmentFeedback, setAssignmentFeedback] = useState<Record<string, { type: "success" | "error"; text: string }>>({});
  const [adminChecks, setAdminChecks] = useState<Record<string, { prev?: boolean; new?: boolean; area?: boolean }>>({});

  const [activeSection, setActiveSection] = useState<"APPLICATIONS" | "USER_MGMT">("APPLICATIONS");
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [appSearchQuery, setAppSearchQuery] = useState("");
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newUserData, setNewUserData] = useState({
    name: "",
    idPassportNumber: "",
    phoneNumber: "",
    country: "Sri Lanka",
    address: "",
    password: "dhamma123",
    role: "STUDENT",
  });
  const [createUserError, setCreateUserError] = useState("");
  const [createUserLoading, setCreateUserLoading] = useState(false);

  const isTeacherApprovedOnline = (app: any, teacherId?: string | null) => {
    if (!teacherId) return true;
    const reviews = app.reviews || [];
    return reviews.some((r: any) => r.reviewerId === teacherId && r.decision === "APPROVED");
  };

  const isAllTeachersTicked = (app: any) => {
    if (!app.newTeacherId || !app.areaTeacherId) return false;
    const prevChecked = !app.previousTeacherId || isTeacherApprovedOnline(app, app.previousTeacherId) || Boolean(adminChecks[app.id]?.prev);
    const newChecked = isTeacherApprovedOnline(app, app.newTeacherId) || Boolean(adminChecks[app.id]?.new);
    const areaChecked = isTeacherApprovedOnline(app, app.areaTeacherId) || Boolean(adminChecks[app.id]?.area);
    return prevChecked && newChecked && areaChecked;
  };

  const handleAdminApprove = async (appId: string) => {
    setProcessing(true);
    try {
      const checks = adminChecks[appId] || {};
      const res = await fetch(`/api/applications/${appId}/admin-approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teacherChecks: checks }),
      });
      if (res.ok) {
        await fetchData();
      } else {
        const errorData = await res.json();
        alert(errorData.error || "Admin approval failed.");
      }
    } catch (err) {
      console.error("Admin approve error:", err);
    }
    setProcessing(false);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateUserLoading(true);
    setCreateUserError("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newUserData),
      });
      const data = await res.json();
      if (res.ok) {
        setShowCreateUserModal(false);
        setNewUserData({
          name: "",
          idPassportNumber: "",
          phoneNumber: "",
          country: "Sri Lanka",
          address: "",
          password: "dhamma123",
          role: "STUDENT",
        });
        await fetchData();
      } else {
        setCreateUserError(data.error || "Failed to create user");
      }
    } catch (err) {
      setCreateUserError("Error creating user");
    }
    setCreateUserLoading(false);
  };

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const fetchData = useCallback(async () => {
    try {
      const [appsRes, statsRes, teachersRes, usersRes] = await Promise.all([
        fetch("/api/applications"),
        fetch("/api/admin/stats"),
        fetch("/api/teachers"),
        user?.role === "ADMIN" ? fetch("/api/admin/users") : Promise.resolve(null),
      ]);
      if (appsRes.ok) {
        const appsData = await appsRes.json();
        setApplications(appsData.applications);
      }
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData.stats);
      }
      if (teachersRes.ok) {
        const teachersData = await teachersRes.json();
        setTeachers(teachersData.teachers);
      }
      if (usersRes && usersRes.ok) {
        const usersData = await usersRes.json();
        setAllUsers(usersData.users || []);
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    }
    setLoading(false);
  }, [user?.role]);

  useEffect(() => {
    if (user && (user.role === "TEACHER" || user.role === "ADMIN")) {
      fetchData();
    }
  }, [user, fetchData]);

  const handleApprove = async (appId: string) => {
    setProcessing(true);
    try {
      const res = await fetch(`/api/applications/${appId}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        await fetchData();
      }
    } catch (err) {
      console.error("Approval error:", err);
    }
    setProcessing(false);
  };

  const handleReject = async (appId: string) => {
    setProcessing(true);
    try {
      const res = await fetch(`/api/applications/${appId}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ remarks }),
      });
      if (res.ok) {
        await fetchData();
        setRejectionModal(null);
        setRemarks("");
      }
    } catch (err) {
      console.error("Rejection error:", err);
    }
    setProcessing(false);
  };

  const handleAssignTeachers = async (appId: string) => {
    const assign = assignments[appId];
    if (!assign?.new || !assign?.area) {
      setAssignmentFeedback(prev => ({ ...prev, [appId]: { type: "error", text: t("dash.assignRequired") } }));
      setTimeout(() => setAssignmentFeedback(prev => { const next = { ...prev }; delete next[appId]; return next; }), 3000);
      return;
    }
    setProcessing(true);
    try {
      const res = await fetch(`/api/applications/${appId}/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          previousTeacherId: assign.prev || null,
          newTeacherId: assign.new,
          areaTeacherId: assign.area,
        }),
      });
      if (res.ok) {
        await fetchData();
        setAssignmentFeedback(prev => ({ ...prev, [appId]: { type: "success", text: t("dash.assignSuccess") } }));
      } else {
        setAssignmentFeedback(prev => ({ ...prev, [appId]: { type: "error", text: t("dash.assignFail") } }));
      }
    } catch (err) {
      console.error("Teacher assign error:", err);
      setAssignmentFeedback(prev => ({ ...prev, [appId]: { type: "error", text: t("dash.assignError") } }));
    }
    setProcessing(false);
    setTimeout(() => setAssignmentFeedback(prev => { const next = { ...prev }; delete next[appId]; return next; }), 3000);
  };

  const handleCertify = async (appId: string) => {
    setProcessing(true);
    try {
      const res = await fetch(`/api/applications/${appId}/certify`, {
        method: "POST"
      });
      if (res.ok) {
        await fetchData();
      } else {
        const errorData = await res.json();
        alert(t("dash.certifyFailed", { error: errorData.error }));
      }
    } catch (err) {
      console.error("Certify error:", err);
    }
    setProcessing(false);
  };

  if (!user) {
    return null;
  }

  const filteredApps = applications.filter((a) => {
    if (filter !== "ALL") {
      if (filter === "ENROLLMENTS") {
        if (user.role === "ADMIN") {
          if (a.status !== "APPROVED") return false;
        } else {
          if (!(a.status === "APPROVED" && (a.newTeacherId === user.userId || a.selectedTeacherId === user.userId || (a as any).course?.teacherId === user.userId || isDirectlyApprovedCourse(a.courseType)))) return false;
        }
      } else if (a.status !== filter) {
        return false;
      }
    }
    if (appSearchQuery.trim()) {
      const q = appSearchQuery.toLowerCase().trim();
      const nameMatch = `${a.firstName || ""} ${a.lastName || ""}`.toLowerCase().includes(q);
      const phoneMatch = (a.phoneNumber || "").toLowerCase().includes(q);
      const idMatch = (a.idPassportNumber || a.passportOrNIC || "").toLowerCase().includes(q);
      const courseMatch = (a.courseType || "").toLowerCase().includes(q) || (a.centerName || "").toLowerCase().includes(q);
      return nameMatch || phoneMatch || idMatch || courseMatch;
    }
    return true;
  });

  const filteredUsers = allUsers.filter((u) => {
    if (userSearchQuery.trim()) {
      const q = userSearchQuery.toLowerCase().trim();
      const nameMatch = (u.name || "").toLowerCase().includes(q);
      const idMatch = (u.idPassportNumber || "").toLowerCase().includes(q);
      const phoneMatch = (u.phoneNumber || "").toLowerCase().includes(q);
      const roleMatch = (u.role || "").toLowerCase().includes(q);
      return nameMatch || idMatch || phoneMatch || roleMatch;
    }
    return true;
  });

  const parseHistory = (json: string) => {
    try { return JSON.parse(json); } catch { return []; }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <ZenBackground />

      <div className="flex-1 relative z-10 max-w-6xl mx-auto w-full px-4 py-8">
        {user.role === "STUDENT" ? (
          <StudentDashboard />
        ) : (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <h1 className="font-serif text-2xl font-bold text-foreground mb-2 lining-nums">
            {user.role === "ADMIN" ? t("dash.titleAdmin") : t("dash.titleTeacher")}
          </h1>
          <p className="text-sm text-warm-gray mb-8">{t("dash.sub")}</p>

          {/* Stats Cards */}
          {stats && (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-8">
              {[
                { label: t("dash.stat.students"), value: stats.totalStudents, icon: Users, color: "text-saffron" },
                { label: t("dash.stat.totalApps"), value: stats.totalApplications, icon: FileText, color: "text-earth" },
                { label: t("dash.stat.pending"), value: stats.pendingApplications, icon: Clock, color: "text-amber-600" },
                { label: t("dash.stat.approved"), value: stats.approvedApplications, icon: CheckCircle, color: "text-green-600" },
                { label: t("dash.stat.rejected"), value: stats.rejectedApplications, icon: XCircle, color: "text-red-500" },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="bg-white/70 backdrop-blur-sm rounded-xl border border-sand/50 p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Icon size={16} className={stat.color} />
                      <span className="text-xs text-warm-gray">{stat.label}</span>
                    </div>
                    <p className="text-2xl font-bold text-foreground lining-nums">{stat.value}</p>
                  </div>
                );
              })}
            </div>
          )}

          {user.role === "ADMIN" && (
            <div className="flex items-center justify-between gap-4 mb-6 border-b border-sand/60 pb-3 flex-wrap">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setActiveSection("APPLICATIONS")}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
                    activeSection === "APPLICATIONS"
                      ? "bg-saffron text-cream shadow-md"
                      : "bg-white/60 text-warm-gray hover:bg-saffron/10 border border-sand/60"
                  }`}
                >
                  <FileText size={16} />
                  Applications ({applications.length})
                </button>
                <button
                  onClick={() => setActiveSection("USER_MGMT")}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
                    activeSection === "USER_MGMT"
                      ? "bg-saffron text-cream shadow-md"
                      : "bg-white/60 text-warm-gray hover:bg-saffron/10 border border-sand/60"
                  }`}
                >
                  <Users size={16} />
                  User Management ({allUsers.length})
                </button>
              </div>
            </div>
          )}

          {(user.role !== "ADMIN" || activeSection === "APPLICATIONS") && (
            <>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-2 flex-wrap">
                  {(user.role === "ADMIN" 
                     ? ["ALL", "PENDING", "UNDER_REVIEW", "APPROVED", "REJECTED"]
                     : ["ALL", "UNDER_REVIEW", "APPROVED", "REJECTED", "ENROLLMENTS"])
                    .map((f) => (
                      <button
                        key={f}
                        onClick={() => setFilter(f)}
                        className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all duration-300 ${
                          filter === f
                            ? "bg-saffron text-cream"
                            : "bg-white/50 text-warm-gray border border-sand/50 hover:bg-saffron/10"
                        }`}
                      >
                        {t(`dash.filter.${f}`)}
                      </button>
                    ))}
                  <span className="text-xs text-warm-gray ml-2">
                    {t("dash.countApps", { count: filteredApps.length })}
                  </span>
                </div>

                {/* Application Search Option */}
                <div className="relative w-full md:w-72">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-warm-gray" />
                  <input
                    type="text"
                    value={appSearchQuery}
                    onChange={(e) => setAppSearchQuery(e.target.value)}
                    placeholder="Search applications..."
                    className="w-full pl-9 pr-4 py-2 rounded-xl bg-white/70 backdrop-blur-sm border border-sand/60 text-xs text-foreground placeholder:text-warm-gray/60 focus:outline-none focus:ring-2 focus:ring-saffron/40"
                  />
                  {appSearchQuery && (
                    <button onClick={() => setAppSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-warm-gray hover:text-foreground">
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>

              {/* Applications List */}
          {loading ? (
            <div className="text-center py-20">
              <div className="w-8 h-8 border-2 border-saffron/30 border-t-saffron rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-warm-gray">{t("dash.loading")}</p>
            </div>
          ) : filteredApps.length === 0 ? (
            <div className="text-center py-16 bg-white/50 rounded-2xl border border-sand/50">
              <BarChart3 size={36} className="mx-auto text-sand mb-3" />
              <p className="text-sm text-warm-gray">{t("dash.noMatch")}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredApps.map((app) => {
                const isExpanded = expandedApp === app.id;
                const history = parseHistory(app.courseHistory);
                return (
                  <div key={app.id} className="bg-white/70 backdrop-blur-sm rounded-xl border border-sand/50 overflow-hidden transition-all duration-500">
                    {/* Header Row */}
                    <button
                      onClick={() => setExpandedApp(isExpanded ? null : app.id)}
                      className="w-full flex items-center justify-between p-4 hover:bg-saffron/5 transition-colors text-left"
                    >
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-saffron/10 flex items-center justify-center flex-shrink-0">
                          <span className="text-xs font-bold text-saffron">
                            {app.firstName?.[0]}{app.lastName?.[0]}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">
                            {app.firstName} {app.lastName}
                          </p>
                          <p className="text-xs text-warm-gray">
                            {t(`course.${app.courseType}`)} &middot; {app.centerName || t("dash.noCenter")} &middot;{" "}
                            {new Date(app.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium ${
                            app.status === "APPROVED"
                              ? "bg-green-50 text-green-700 border border-green-200"
                              : app.status === "REJECTED"
                                ? "bg-red-50 text-red-700 border border-red-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {t(`status.${app.status}`)}
                        </span>
                        {isExpanded ? <ChevronUp size={16} className="text-warm-gray" /> : <ChevronDown size={16} className="text-warm-gray" />}
                      </div>
                    </button>

                    {/* Expanded Details (6-page review) */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.4, ease: "easeInOut" }}
                          className="overflow-hidden"
                        >
                          <div className="border-t border-sand/50 p-5 space-y-5">
                            {/* Page 1 Summary */}
                            <div>
                              <h4 className="text-xs font-semibold text-saffron uppercase tracking-wider mb-2">{t("dash.page1")}</h4>
                              <div className="grid sm:grid-cols-3 gap-2 text-xs">
                                <p>
                                  <span className="text-warm-gray">{t("dash.dob")}:</span> {app.dateOfBirth}
                                  {app.dateOfBirth && Math.floor((new Date().getTime() - new Date(app.dateOfBirth).getTime()) / 3.15576e+10) < 18 && (
                                    <span className="ml-2 px-1.5 py-0.5 rounded bg-red-50 text-red-600 border border-red-200 font-bold text-[10px]">
                                      {t("dash.under18", { age: Math.floor((new Date().getTime() - new Date(app.dateOfBirth).getTime()) / 3.15576e+10) })}
                                    </span>
                                  )}
                                </p>
                                <p><span className="text-warm-gray">{t("dash.gender")}:</span> {app.gender}</p>
                                <p><span className="text-warm-gray">{t("dash.country")}:</span> {app.nationality}</p>
                                <p><span className="text-warm-gray">{t("dash.idPassport")}:</span> {app.passportOrNIC || app.idPassportNumber || app.email || "N/A"}</p>
                                <p><span className="text-warm-gray">{t("apply.identity.email") || "Email"}:</span> {app.email || "N/A"}</p>
                                <p><span className="text-warm-gray">{t("dash.phone")}:</span> {app.phoneNumber}</p>
                                <p><span className="text-warm-gray">{t("apply.identity.address") || "Address"}:</span> {[app.address, app.city, app.country].filter(Boolean).join(", ") || "N/A"}</p>
                                <p><span className="text-warm-gray">{t("apply.identity.education") || "Education Level"}:</span> {app.educationLevel || "N/A"}</p>
                                <p><span className="text-warm-gray">{t("apply.identity.sinhala") || "Sinhala Proficiency"}:</span> {app.sinhalaProficiency || "N/A"}</p>
                                <p><span className="text-warm-gray">{t("dash.languages")}:</span> {app.languagesSpoken}</p>
                                <p><span className="text-warm-gray">{t("dash.emergency")}:</span> {app.emergencyContact} ({app.emergencyPhone})</p>
                                {app.pregnancyStatus && app.pregnancyStatus !== "N/A" && (
                                  <p><span className="text-warm-gray">{t("dash.pregnancy")}:</span> {app.pregnancyStatus} {app.pregnancyMonths ? `(${app.pregnancyMonths})` : ""}</p>
                                )}
                              </div>
                            </div>

                            {/* Page 2 Summary */}
                            <div>
                              <h4 className="text-xs font-semibold text-saffron uppercase tracking-wider mb-2">{t("dash.page2")}</h4>
                              <div className="flex flex-wrap gap-2 mb-2">
                                {[
                                  { key: "apply.medical.diabetes", val: app.hasDiabetes },
                                  { key: "apply.medical.heart", val: app.hasHeartCondition },
                                  { key: "apply.medical.epilepsy", val: app.hasEpilepsy },
                                  { key: "apply.medical.asthma", val: app.hasAsthma },
                                  { key: "apply.medical.back", val: app.hasBackProblems },
                                  { key: "apply.medical.bp", val: app.hasHighBloodPressure },
                                  { key: "apply.medical.hepatitis", val: app.hasHepatitis },
                                  { key: "apply.medical.tb", val: app.hasTuberculosis },
                                  { key: "apply.medical.typhoid", val: app.hasTyphoid },
                                  { key: "apply.medical.otherInfectious", val: app.hasOtherInfectious },
                                  { key: "apply.medical.depression", val: app.hasDepression },
                                  { key: "apply.medical.anxiety", val: app.hasAnxiety },
                                  { key: "apply.medical.schizophrenia", val: app.hasSchizophrenia },
                                ].map((c) => (
                                  <span
                                    key={c.key}
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                                      c.val ? "bg-red-50 text-red-600 border border-red-200" : "bg-green-50 text-green-600 border border-green-200"
                                    }`}
                                  >
                                    {t(c.key)}: {c.val ? t("common.yes") : t("common.no")}
                                  </span>
                                ))}
                              </div>
                              {app.usesDrugs && <p className="text-xs text-warm-gray mt-1"><span className="text-red-600 font-medium">{t("dash.usesDrugs")}:</span> {app.drugDetails}</p>}
                              {app.otherConditions && <p className="text-xs text-warm-gray mt-1"><span className="font-medium">{t("dash.other")}:</span> {app.otherConditions}</p>}
                              {app.currentMedications && <p className="text-xs text-warm-gray mt-1"><span className="font-medium">{t("dash.medications")}:</span> {app.currentMedications}</p>}
                              {app.dietaryRequirements && <p className="text-xs text-warm-gray mt-1"><span className="font-medium">{t("dash.dietary")}:</span> {app.dietaryRequirements}</p>}
                            </div>

                            {/* Page 3 Summary */}
                            <div>
                              <h4 className="text-xs font-semibold text-saffron uppercase tracking-wider mb-2">{t("dash.page3")}</h4>
                              <div className="grid sm:grid-cols-3 gap-2 text-xs">
                                <p><span className="text-warm-gray">{t("dash.maritalStatus")}:</span> {app.maritalStatus}</p>
                                {app.maritalStatus === "Married" && <p><span className="text-warm-gray">{t("dash.spouse")}:</span> {app.spouseName}</p>}
                                <p><span className="text-warm-gray">{t("dash.dependents")}:</span> {app.dependentsCount}</p>
                                <p><span className="text-warm-gray">{t("dash.nextOfKin")}:</span> {app.nextOfKinName} ({app.nextOfKinRelationship})</p>
                                <p><span className="text-warm-gray">{t("dash.kinContact")}:</span> {app.nextOfKinContact}</p>
                                <p><span className="text-warm-gray">{t("dash.familyAware")}:</span> {app.familyAware ? t("common.yes") : t("common.no")}</p>
                                <p><span className="text-warm-gray">{t("apply.family.involvedQ") || "Family Involved"}:</span> {app.familyInvolved ? t("common.yes") : t("common.no")}</p>
                                {app.familyInvolved && <p><span className="text-warm-gray">{t("apply.family.memberName") || "Family Member"}:</span> {app.familyMemberName || "N/A"}</p>}
                              </div>
                              {app.familyHealthHistory && <p className="text-xs text-warm-gray mt-1"><span className="font-medium">{t("dash.familyHealth")}:</span> {app.familyHealthHistory}</p>}
                            </div>

                            {/* Page 4 Summary */}
                            <div>
                              <h4 className="text-xs font-semibold text-saffron uppercase tracking-wider mb-2">{t("dash.page4")}</h4>
                              <div className="grid sm:grid-cols-3 gap-2 text-xs mb-2">
                                <p><span className="text-warm-gray">{t("dash.occupation")}:</span> {app.occupation}</p>
                                <p><span className="text-warm-gray">{t("dash.employer")}:</span> {app.employer}</p>
                                <p><span className="text-warm-gray">{t("dash.employerContact")}:</span> {app.employerContact}</p>
                                <p><span className="text-warm-gray">{t("apply.practice.howHeard") || "How Heard"}:</span> {app.howHeardAboutUs || "N/A"}</p>
                                <p><span className="text-warm-gray">{t("apply.practice.dailyQ") || "Daily Practice"}:</span> {app.dailyPractice ? t("common.yes") : t("common.no")} {app.dailyPractice && app.practiceHoursPerDay ? `(${app.practiceHoursPerDay} hrs/day)` : ""}</p>
                                <p><span className="text-warm-gray">{t("apply.practice.preceptsQ") || "Follows 5 Precepts"}:</span> {app.followsFivePrecepts ? t("common.yes") : t("common.no")}</p>
                                <p><span className="text-warm-gray">{t("apply.practice.referredBy") || "Referred By"}:</span> {app.referredByPerson || "N/A"}</p>
                              </div>
                              {app.practiceDetails && <p className="text-xs text-warm-gray mt-1"><span className="font-medium">{t("apply.practice.details") || "Practice Details"}:</span> {app.practiceDetails}</p>}
                              {app.pastMeditationPractices && <p className="text-xs text-warm-gray mt-1"><span className="font-medium">{t("apply.practice.past") || "Past Practices"}:</span> {app.pastMeditationPractices}</p>}
                              {app.reasonForAttending && <p className="text-xs text-warm-gray mt-1"><span className="font-medium">{t("dash.reason")}:</span> {app.reasonForAttending}</p>}
                              {app.specialRequests && <p className="text-xs text-warm-gray mt-1"><span className="font-medium">{t("dash.specialRequests")}:</span> {app.specialRequests}</p>}
                              <p className="text-xs mt-2">
                                <span className="text-warm-gray">{t("dash.disciplineDecl")}:</span>{" "}
                                <span className={app.disciplineDeclaration ? "text-green-600 font-medium" : "text-red-600 font-medium"}>
                                  {app.disciplineDeclaration ? t("dash.accepted") : t("dash.notAccepted")}
                                </span>
                                {" | "}
                                <span className="text-warm-gray">{t("dash.finalInstr")}:</span>{" "}
                                <span className={app.finalInstructions ? "text-green-600 font-medium" : "text-red-600 font-medium"}>
                                  {app.finalInstructions ? t("dash.accepted") : t("dash.notAccepted")}
                                </span>
                              </p>
                            </div>

                            {/* Page 5 - Course History */}
                            <div>
                              <h4 className="text-xs font-semibold text-saffron uppercase tracking-wider mb-2">{t("dash.page5")}</h4>
                              {history && history.length > 0 ? (
                                <div className="grid sm:grid-cols-2 gap-2 text-xs">
                                  <p><span className="text-warm-gray">{t("dash.10day")}:</span> {history[0].manual10DayCount}</p>
                                  <p><span className="text-warm-gray">{t("dash.20day")}:</span> {history[0].manual20DayCount}</p>
                                  <p><span className="text-warm-gray">{t("dash.30day")}:</span> {history[0].manual30DayCount}</p>
                                  <p><span className="text-warm-gray">{t("dash.lastEnd")}:</span> {history[0].lastCourseEndDate || t("common.na")}</p>
                                  <p><span className="text-warm-gray">{t("dash.prevTeacher")}:</span> {teachers.find(tt => tt.id === history[0].previousTeacherId)?.name || history[0].previousTeacherId || t("common.na")}</p>
                                </div>
                              ) : (
                                <p className="text-xs text-warm-gray">{t("dash.noHistory")}</p>
                              )}
                            </div>

                            {/* Page 6 - Internal (Teacher/Admin only) */}
                            <div className="bg-cream-dark/50 rounded-xl p-4 border border-saffron/10">
                              <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider mb-3">
                                {t("dash.page6")}
                              </h4>
                              <div className="mb-4">
                                {user.role === "ADMIN" ? (
                                  <div className="space-y-3">
                                    <h5 className="text-xs font-semibold text-foreground">{t("dash.assignTeachers")}</h5>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                      <div>
                                        <label className="block text-[10px] text-warm-gray mb-1">{t("dash.prevTeacherOpt")}</label>
                                        <select
                                          value={assignments[app.id]?.prev ?? app.previousTeacherId ?? ""}
                                          onChange={(e) => setAssignments(prev => ({ ...prev, [app.id]: { ...prev[app.id], prev: e.target.value } }))}
                                          className="w-full px-2 py-1 text-xs rounded border border-sand bg-white"
                                        >
                                          <option value="">{t("common.none")}</option>
                                          {teachers.map((tc) => <option key={tc.id} value={tc.id}>{tc.name}</option>)}
                                        </select>
                                      </div>
                                      <div>
                                        <label className="block text-[10px] text-warm-gray mb-1">{t("dash.newTeacherReq")}</label>
                                        <select
                                          value={assignments[app.id]?.new ?? app.newTeacherId ?? ""}
                                          onChange={(e) => setAssignments(prev => ({ ...prev, [app.id]: { ...prev[app.id], new: e.target.value } }))}
                                          className="w-full px-2 py-1 text-xs rounded border border-sand bg-white"
                                        >
                                          <option value="">{t("dash.selectNewTeacher")}</option>
                                          {teachers.map((tc) => <option key={tc.id} value={tc.id}>{tc.name}</option>)}
                                        </select>
                                      </div>
                                      <div>
                                        <label className="block text-[10px] text-warm-gray mb-1">{t("dash.areaTeacherReq")}</label>
                                        <select
                                          value={assignments[app.id]?.area ?? app.areaTeacherId ?? ""}
                                          onChange={(e) => setAssignments(prev => ({ ...prev, [app.id]: { ...prev[app.id], area: e.target.value } }))}
                                          className="w-full px-2 py-1 text-xs rounded border border-sand bg-white"
                                        >
                                          <option value="">{t("dash.selectAreaTeacher")}</option>
                                          {teachers.map((tc) => <option key={tc.id} value={tc.id}>{tc.name}</option>)}
                                        </select>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-3 mt-2">
                                      <button
                                        onClick={() => handleAssignTeachers(app.id)}
                                        disabled={processing}
                                        title={t("tt.assign")}
                                        className="px-3 py-1.5 bg-saffron text-cream text-xs font-medium rounded hover:bg-saffron-dark transition-colors disabled:opacity-50"
                                      >
                                        {t("dash.saveAssignments")}
                                      </button>
                                      <AnimatePresence>
                                        {assignmentFeedback[app.id] && (
                                          <motion.span
                                            initial={{ opacity: 0, x: -5 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0 }}
                                            className={`text-xs font-medium ${assignmentFeedback[app.id].type === "success" ? "text-green-600" : "text-red-600"}`}
                                          >
                                            {assignmentFeedback[app.id].text}
                                          </motion.span>
                                        )}
                                      </AnimatePresence>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="space-y-1 text-xs">
                                    <p><span className="text-warm-gray font-medium">{t("dash.prevTeacher")}:</span> {teachers.find(tc => tc.id === app.previousTeacherId)?.name || t("common.none")}</p>
                                    <p><span className="text-warm-gray font-medium">{t("dash.newTeacher")}:</span> {teachers.find(tc => tc.id === app.newTeacherId)?.name || t("dash.unassigned")}</p>
                                    <p><span className="text-warm-gray font-medium">{t("dash.areaTeacher")}:</span> {teachers.find(tc => tc.id === app.areaTeacherId)?.name || t("dash.unassigned")}</p>
                                    <p className="mt-2"><span className="text-warm-gray font-medium">{t("dash.currentStage")}:</span> <span className="font-semibold text-saffron">{app.currentReviewStage ? t(`dash.stage.${app.currentReviewStage}`) : t("dash.waitingAssignment")}</span></p>
                                  </div>
                                )}
                              </div>
                              {app.assistantTeacherRemarks && (
                                <p className="text-xs mb-2">
                                  <span className="text-warm-gray font-medium">{t("dash.prevTeacherRemarks")}:</span>{" "}
                                  {app.assistantTeacherRemarks}
                                </p>
                              )}
                              {app.regionalCoordinatorRemarks && (
                                <p className="text-xs mb-2">
                                  <span className="text-warm-gray font-medium">{t("dash.prevCoordRemarks")}:</span>{" "}
                                  {app.regionalCoordinatorRemarks}
                                </p>
                              )}
                              {app.status === "REJECTED" && (
                                (() => {
                                  // @ts-ignore
                                  const rejection = app.reviews?.find((r: any) => r.decision === "REJECTED");
                                  if (!rejection) return null;
                                  const rejectingTeacher = teachers.find(tc => tc.id === rejection.reviewerId)?.name || t("dash.aTeacher");
                                  return (
                                    <div className="mt-3 p-3 bg-red-50 border border-red-100 rounded-lg">
                                      <p className="text-xs text-red-800 font-medium">{t("dash.rejectedBy", { name: rejectingTeacher })}</p>
                                      <p className="text-xs text-red-600 mt-1">{t("dash.rejectReason", { reason: rejection.remarks })}</p>
                                    </div>
                                  );
                                })()
                              )}

                            </div>

                            {/* Action Buttons */}
                            {user.role === "ADMIN" && (app.status === "PENDING" || app.status === "UNDER_REVIEW") && !isDirectlyApprovedCourse(app.courseType) && (
                              <div className="mt-4 pt-3 border-t border-sand/40">
                                <h5 className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
                                  <Users size={14} className="text-saffron" />
                                  Teacher Verification Check & Admin Approval
                                </h5>
                                <p className="text-[11px] text-warm-gray mb-3">
                                  Check each teacher box when their approval is confirmed. All assigned teachers must be ticked before the admin can approve.
                                </p>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-4">
                                  {/* Previous Teacher Check */}
                                  <div className={`p-2.5 rounded-lg border flex items-center justify-between text-xs ${!app.previousTeacherId ? "bg-gray-50 border-gray-200 opacity-60" : isTeacherApprovedOnline(app, app.previousTeacherId) ? "bg-green-50 border-green-200" : "bg-white border-sand"}`}>
                                    <div className="flex flex-col overflow-hidden">
                                      <span className="font-semibold text-foreground truncate">Previous Teacher</span>
                                      <span className="text-[10px] text-warm-gray truncate">{app.previousTeacherId ? teachers.find(t => t.id === app.previousTeacherId)?.name || "Assigned" : "Not Assigned / Optional"}</span>
                                    </div>
                                    {app.previousTeacherId && (
                                      isTeacherApprovedOnline(app, app.previousTeacherId) ? (
                                        <span className="px-2 py-0.5 rounded text-[10px] bg-green-100 text-green-800 font-medium whitespace-nowrap">Approved Online</span>
                                      ) : (
                                        <input
                                          type="checkbox"
                                          checked={Boolean(adminChecks[app.id]?.prev)}
                                          onChange={(e) => setAdminChecks(prev => ({ ...prev, [app.id]: { ...prev[app.id], prev: e.target.checked } }))}
                                          className="w-4 h-4 text-saffron rounded border-sand focus:ring-saffron cursor-pointer"
                                        />
                                      )
                                    )}
                                  </div>

                                  {/* New Teacher Check */}
                                  <div className={`p-2.5 rounded-lg border flex items-center justify-between text-xs ${!app.newTeacherId ? "bg-red-50 border-red-200" : isTeacherApprovedOnline(app, app.newTeacherId) ? "bg-green-50 border-green-200" : "bg-white border-sand"}`}>
                                    <div className="flex flex-col overflow-hidden">
                                      <span className="font-semibold text-foreground truncate">New Teacher</span>
                                      <span className="text-[10px] text-warm-gray truncate">{app.newTeacherId ? teachers.find(t => t.id === app.newTeacherId)?.name || "Assigned" : "Required (Assign Above)"}</span>
                                    </div>
                                    {app.newTeacherId && (
                                      isTeacherApprovedOnline(app, app.newTeacherId) ? (
                                        <span className="px-2 py-0.5 rounded text-[10px] bg-green-100 text-green-800 font-medium whitespace-nowrap">Approved Online</span>
                                      ) : (
                                        <input
                                          type="checkbox"
                                          checked={Boolean(adminChecks[app.id]?.new)}
                                          onChange={(e) => setAdminChecks(prev => ({ ...prev, [app.id]: { ...prev[app.id], new: e.target.checked } }))}
                                          className="w-4 h-4 text-saffron rounded border-sand focus:ring-saffron cursor-pointer"
                                        />
                                      )
                                    )}
                                  </div>

                                  {/* Area Teacher Check */}
                                  <div className={`p-2.5 rounded-lg border flex items-center justify-between text-xs ${!app.areaTeacherId ? "bg-red-50 border-red-200" : isTeacherApprovedOnline(app, app.areaTeacherId) ? "bg-green-50 border-green-200" : "bg-white border-sand"}`}>
                                    <div className="flex flex-col overflow-hidden">
                                      <span className="font-semibold text-foreground truncate">Area Teacher</span>
                                      <span className="text-[10px] text-warm-gray truncate">{app.areaTeacherId ? teachers.find(t => t.id === app.areaTeacherId)?.name || "Assigned" : "Required (Assign Above)"}</span>
                                    </div>
                                    {app.areaTeacherId && (
                                      isTeacherApprovedOnline(app, app.areaTeacherId) ? (
                                        <span className="px-2 py-0.5 rounded text-[10px] bg-green-100 text-green-800 font-medium whitespace-nowrap">Approved Online</span>
                                      ) : (
                                        <input
                                          type="checkbox"
                                          checked={Boolean(adminChecks[app.id]?.area)}
                                          onChange={(e) => setAdminChecks(prev => ({ ...prev, [app.id]: { ...prev[app.id], area: e.target.checked } }))}
                                          className="w-4 h-4 text-saffron rounded border-sand focus:ring-saffron cursor-pointer"
                                        />
                                      )
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-3">
                                  <button
                                    onClick={() => handleAdminApprove(app.id)}
                                    disabled={processing || !isAllTeachersTicked(app)}
                                    title={!isAllTeachersTicked(app) ? "All assigned teachers must be ticked before admin approval" : "Approve Application"}
                                    className={`flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${
                                      isAllTeachersTicked(app)
                                        ? "bg-saffron text-cream hover:bg-saffron-dark shadow-sm cursor-pointer"
                                        : "bg-gray-200 text-gray-500 cursor-not-allowed border border-gray-300"
                                    }`}
                                  >
                                    {isAllTeachersTicked(app) ? <Unlock size={16} /> : <Lock size={16} />}
                                    Approve Application
                                  </button>
                                  <button
                                    onClick={() => setRejectionModal(app.id)}
                                    disabled={processing}
                                    title={t("tt.reject")}
                                    className="flex items-center gap-2 px-5 py-2 rounded-xl bg-red-500 text-white text-sm font-medium hover:bg-red-600 transition-all duration-300 disabled:opacity-50"
                                  >
                                    <X size={16} />
                                    {t("dash.reject")}
                                  </button>
                                </div>
                              </div>
                            )}
                            {user.role !== "ADMIN" && (app.status === "PENDING" || app.status === "UNDER_REVIEW") && app.currentReviewStage && (
                              <div className="flex items-center gap-3 pt-2">
                                <button
                                  onClick={() => handleApprove(app.id)}
                                  disabled={processing}
                                  title={t("tt.approve")}
                                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-saffron text-cream text-sm font-medium hover:bg-saffron-dark transition-all duration-300 disabled:opacity-50"
                                >
                                  <Check size={16} />
                                  {t("dash.approve")}
                                </button>
                                <button
                                  onClick={() => setRejectionModal(app.id)}
                                  disabled={processing}
                                  title={t("tt.reject")}
                                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-red-500 text-white text-sm font-medium hover:bg-red-600 transition-all duration-300 disabled:opacity-50"
                                >
                                  <X size={16} />
                                  {t("dash.reject")}
                                </button>
                              </div>
                            )}

                            {user.role !== "ADMIN" && filter === "ENROLLMENTS" && app.status === "APPROVED" && !app.isCompleted && (
                              <div className="flex items-center gap-3 pt-2">
                                <button
                                  onClick={() => handleCertify(app.id)}
                                  disabled={processing}
                                  title={t("tt.certify")}
                                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-green-600 text-white text-sm font-medium hover:bg-green-700 transition-all duration-300 disabled:opacity-50"
                                >
                                  <CheckCircle size={16} />
                                  {t("dash.certify")}
                                </button>
                              </div>
                            )}
                            {user.role !== "ADMIN" && filter === "ENROLLMENTS" && app.status === "APPROVED" && app.isCompleted && (
                              <div className="flex items-center gap-3 pt-2">
                                <span className="flex items-center gap-2 px-4 py-1.5 rounded-xl bg-green-50 text-green-700 text-sm font-medium border border-green-200">
                                  <CheckCircle size={16} />
                                  {t("dash.certified")}
                                </span>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}
          </>
          )}

          {user.role === "ADMIN" && activeSection === "USER_MGMT" && (
            <div className="space-y-6">
              {/* User Management Header */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/70 backdrop-blur-sm p-4 rounded-2xl border border-sand/50">
                <div className="relative w-full md:w-80">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-warm-gray" />
                  <input
                    type="text"
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    placeholder="Search users by name, ID, or phone..."
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white/90 border border-sand/60 text-xs text-foreground placeholder:text-warm-gray/60 focus:outline-none focus:ring-2 focus:ring-saffron/40"
                  />
                  {userSearchQuery && (
                    <button onClick={() => setUserSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-warm-gray hover:text-foreground">
                      <X size={14} />
                    </button>
                  )}
                </div>

                <button
                  onClick={() => setShowCreateUserModal(true)}
                  className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-saffron text-cream text-sm font-medium hover:bg-saffron-dark transition-all duration-300 shadow-sm"
                >
                  <UserPlus size={16} />
                  Create Student Account
                </button>
              </div>

              {/* Users List */}
              {loading ? (
                <div className="text-center py-20">
                  <div className="w-8 h-8 border-2 border-saffron/30 border-t-saffron rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-sm text-warm-gray">{t("dash.loading")}</p>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center py-16 bg-white/50 rounded-2xl border border-sand/50">
                  <Users size={36} className="mx-auto text-sand mb-3" />
                  <p className="text-sm text-warm-gray">No users found.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredUsers.map((u) => {
                    const studentApps = applications.filter(a => a.userId === u.id);
                    return (
                      <div key={u.id} className="bg-white/80 backdrop-blur-sm p-5 rounded-2xl border border-sand/60 hover:shadow-md transition-all duration-300 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-3 mb-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-11 h-11 rounded-full bg-saffron/10 flex items-center justify-center font-bold text-saffron text-sm flex-shrink-0">
                                {u.name?.[0] || "U"}
                              </div>
                              <div className="min-w-0">
                                <h4 className="font-semibold text-foreground text-sm truncate">{u.name}</h4>
                                <p className="text-xs text-warm-gray truncate">ID: {u.idPassportNumber}</p>
                              </div>
                            </div>
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap ${
                              u.role === "ADMIN" ? "bg-purple-100 text-purple-800" : u.role === "TEACHER" ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-800"
                            }`}>
                              {u.role}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-xs text-warm-gray mb-4 pt-3 border-t border-sand/40">
                            <div>
                              <span className="block text-[10px] text-warm-gray/70 uppercase tracking-wider">Phone</span>
                              <span className="text-foreground font-medium truncate block">{u.phoneNumber || "Not provided"}</span>
                            </div>
                            <div>
                              <span className="block text-[10px] text-warm-gray/70 uppercase tracking-wider">Applications</span>
                              <span className="text-foreground font-medium">{studentApps.length} submitted</span>
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-sand/40 flex items-center justify-end gap-2">
                          <button
                            onClick={() => router.push(`/apply?targetUserId=${u.id}&studentName=${encodeURIComponent(u.name)}`)}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-saffron/15 text-saffron hover:bg-saffron hover:text-cream text-xs font-semibold transition-all duration-300 cursor-pointer"
                          >
                            <ExternalLink size={14} />
                            Fill Profile & Apply (Full Access)
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </motion.div>
        )}
      </div>

      {/* Create User Modal */}
      <AnimatePresence>
        {showCreateUserModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowCreateUserModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-cream rounded-2xl border border-sand/50 shadow-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-sand/50">
                <h3 className="font-serif text-lg font-bold text-foreground flex items-center gap-2">
                  <UserPlus size={18} className="text-saffron" />
                  Create Student Account
                </h3>
                <button onClick={() => setShowCreateUserModal(false)} className="text-warm-gray hover:text-foreground">
                  <X size={18} />
                </button>
              </div>

              {createUserError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600">
                  {createUserError}
                </div>
              )}

              <form onSubmit={handleCreateUser} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={newUserData.name}
                    onChange={(e) => setNewUserData({ ...newUserData, name: e.target.value })}
                    placeholder="e.g. Saman Perera"
                    className="w-full px-4 py-2.5 rounded-xl border border-sand bg-white text-foreground text-xs focus:ring-2 focus:ring-saffron/40 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">ID / Passport Number *</label>
                  <input
                    type="text"
                    required
                    value={newUserData.idPassportNumber}
                    onChange={(e) => setNewUserData({ ...newUserData, idPassportNumber: e.target.value })}
                    placeholder="e.g. 951234567V or N1234567"
                    className="w-full px-4 py-2.5 rounded-xl border border-sand bg-white text-foreground text-xs focus:ring-2 focus:ring-saffron/40 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">Phone Number *</label>
                    <input
                      type="text"
                      required
                      value={newUserData.phoneNumber}
                      onChange={(e) => setNewUserData({ ...newUserData, phoneNumber: e.target.value })}
                      placeholder="+94771234567"
                      className="w-full px-4 py-2.5 rounded-xl border border-sand bg-white text-foreground text-xs focus:ring-2 focus:ring-saffron/40 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">Role</label>
                    <select
                      value={newUserData.role}
                      onChange={(e) => setNewUserData({ ...newUserData, role: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-sand bg-white text-foreground text-xs focus:ring-2 focus:ring-saffron/40 focus:outline-none"
                    >
                      <option value="STUDENT">STUDENT</option>
                      <option value="TEACHER">TEACHER</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">Country</label>
                    <input
                      type="text"
                      value={newUserData.country}
                      onChange={(e) => setNewUserData({ ...newUserData, country: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-sand bg-white text-foreground text-xs focus:ring-2 focus:ring-saffron/40 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">Initial Password *</label>
                    <input
                      type="text"
                      required
                      value={newUserData.password}
                      onChange={(e) => setNewUserData({ ...newUserData, password: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-sand bg-white text-foreground text-xs focus:ring-2 focus:ring-saffron/40 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">Address</label>
                  <input
                    type="text"
                    value={newUserData.address}
                    onChange={(e) => setNewUserData({ ...newUserData, address: e.target.value })}
                    placeholder="Residential address"
                    className="w-full px-4 py-2.5 rounded-xl border border-sand bg-white text-foreground text-xs focus:ring-2 focus:ring-saffron/40 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateUserModal(false)}
                    className="flex-1 py-2.5 rounded-xl border border-sand text-warm-gray hover:text-foreground text-xs font-medium transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createUserLoading}
                    className="flex-1 py-2.5 rounded-xl bg-saffron text-cream hover:bg-saffron-dark text-xs font-medium transition-all duration-300 disabled:opacity-50 cursor-pointer"
                  >
                    {createUserLoading ? "Creating..." : "Create Account"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rejection Modal */}
      <AnimatePresence>
        {rejectionModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setRejectionModal(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-cream rounded-2xl border border-sand/50 shadow-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto"
            >
              <h3 className="font-serif text-lg font-bold text-red-600 mb-4">{t("dash.rejectTitle")}</h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">{t("dash.rejectLabel")}</label>
                  <p className="text-xs text-warm-gray mb-2">{t("dash.rejectHint")}</p>
                  <textarea
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-sand bg-white text-foreground text-sm resize-none focus:outline-none focus:ring-2 focus:ring-red-500/50"
                    rows={4}
                    placeholder={t("dash.rejectPlaceholder")}
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 mt-6">
                <button
                  onClick={() => handleReject(rejectionModal)}
                  disabled={processing || !remarks.trim()}
                  title={t("tt.reject")}
                  className="flex-1 flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-red-500 text-white text-sm font-medium hover:bg-red-600 transition-all duration-300 disabled:opacity-50"
                >
                  <X size={16} />
                  {processing ? t("common.processing") : t("dash.confirmReject")}
                </button>
              </div>

              <button
                onClick={() => setRejectionModal(null)}
                className="w-full mt-3 py-2 text-sm text-warm-gray hover:text-foreground transition-colors text-center"
              >
                {t("common.cancel")}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
