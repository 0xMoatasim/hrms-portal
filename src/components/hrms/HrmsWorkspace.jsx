"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "primereact/badge";
import { Button } from "primereact/button";
import { PostSignupOnboarding } from "@/components/PostSignupOnboarding";
import { AdminConsoleModule } from "@/components/hrms/AdminConsoleModule";
import { AttendanceModule } from "@/components/hrms/AttendanceModule";
import { DirectoryOrgModule } from "@/components/hrms/DirectoryOrgModule";
import { EngagementModule } from "@/components/hrms/EngagementModule";
import { LeaveModule } from "@/components/hrms/LeaveModule";
import { LmsModule } from "@/components/hrms/LmsModule";
import {
  LocationTimeBar,
  LocationTimeProvider,
} from "@/components/hrms/LocationTimeBar";
import { PayrollModule } from "@/components/hrms/PayrollModule";
import { PerformanceModule } from "@/components/hrms/PerformanceModule";
import { formatInr, PrimeProgress, SectionCard } from "@/components/hrms/PrimeUiHelpers";
import { TicketingModule } from "@/components/hrms/TicketingModule";
import { TravelExpensesModule } from "@/components/hrms/TravelExpensesModule";
import { apiFetch } from "@/lib/apiClient";
import { computeEnpsScore } from "@/lib/hrmsStore";

export function HrmsWorkspace({ session, onSessionUpdated }) {
  const isAdmin = session.role === "admin";
  const [activeSection, setActiveSection] = useState("overview");
  const [workspaceData, setWorkspaceData] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await apiFetch("/api/hrms/bootstrap");
      setWorkspaceData(res.workspace);
      setUsers(res.users || []);
      if (res.currentUser && onSessionUpdated) {
        onSessionUpdated(res.currentUser);
      }
    } finally {
      setLoading(false);
    }
  }, [onSessionUpdated]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  if (loading || !workspaceData) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 text-center sm:px-6 lg:px-8">
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Syncing workspace with MongoDB Atlas...
        </p>
      </div>
    );
  }

  const data = workspaceData;
  const pendingLeaves = data.leaveRequests.filter(
    (r) => r.status === "Pending"
  ).length;
  const pendingClaims = data.expenseClaims.filter(
    (c) => c.status === "Pending"
  ).length;
  const openTickets = data.tickets.filter((t) => t.status !== "Resolved").length;
  const pendingCompliance = data.courses.filter(
    (c) => c.mandatory && c.status !== "Completed"
  ).length;
  const annualAvailable =
    (data.leaveBalances[0]?.total ?? 0) -
    (data.leaveBalances[0]?.used ?? 0) -
    (data.leaveBalances[0]?.pending ?? 0);
  const enps = computeEnpsScore(data.enpsResponses.map((r) => r.score)).enps;

  const navItems = [
    { id: "overview", label: "Overview", icon: "pi-home" },
    ...(isAdmin
      ? [{ id: "admin", label: "Admin Console", icon: "pi-shield" }]
      : []),
    {
      id: "leave",
      label: "Leave & Time Off",
      icon: "pi-calendar",
      badge: pendingLeaves || undefined,
    },
    { id: "attendance", label: "Attendance & Geo", icon: "pi-map-marker" },
    { id: "payroll", label: "Payroll & Tax", icon: "pi-wallet" },
    {
      id: "travel",
      label: "Travel & Expenses",
      icon: "pi-receipt",
      badge: pendingClaims || undefined,
    },
    { id: "performance", label: "Performance & KPIs", icon: "pi-chart-line" },
    {
      id: "lms",
      label: "LMS & Compliance",
      icon: "pi-book",
      badge: pendingCompliance || undefined,
    },
    { id: "engagement", label: "Rewards & Surveys", icon: "pi-heart" },
    { id: "directory", label: "Directory & Org Chart", icon: "pi-sitemap" },
    {
      id: "ticketing",
      label: "HR / IT / Fin Desk",
      icon: "pi-ticket",
      badge: openTickets || undefined,
    },
    { id: "onboarding", label: "My Profile / Onboarding", icon: "pi-id-card" },
  ];

  const activeNav = navItems.find((item) => item.id === activeSection) ?? navItems[0];

  return (
    <LocationTimeProvider>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <div className="rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-3 px-2 py-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  HRMS Modules
                </p>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Employee Self-Service Suite
                </p>
              </div>

              <nav aria-label="HRMS Modules" className="space-y-1">
                {navItems.map((item) => {
                  const isActive = item.id === activeSection;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveSection(item.id)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-medium transition ${
                        isActive
                          ? "bg-blue-600 text-white shadow-sm"
                          : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <i className={`pi ${item.icon} text-xs`} />
                        {item.label}
                      </span>
                      {item.badge !== undefined && (
                        <Badge
                          value={item.badge}
                          severity={isActive ? "info" : "secondary"}
                        />
                      )}
                    </button>
                  );
                })}
              </nav>

              <div className="mt-4 border-t border-zinc-200 pt-3 dark:border-zinc-800">
                <Button
                  type="button"
                  label="Sync Data"
                  icon="pi pi-refresh"
                  size="small"
                  severity="secondary"
                  text
                  className="w-full"
                  onClick={loadBootstrap}
                />
              </div>
            </div>
          </aside>

          <div className="space-y-6 lg:col-span-9">
            <LocationTimeBar />

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-5 py-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                  {activeNav.label}
                </h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Welcome, {session.fullName}
                </p>
              </div>
              {activeSection !== "overview" && (
                <Button
                  type="button"
                  label="Overview"
                  icon="pi pi-arrow-left"
                  size="small"
                  severity="secondary"
                  outlined
                  onClick={() => setActiveSection("overview")}
                />
              )}
            </div>

            {activeSection === "overview" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                    <p className="text-xs text-zinc-500">Annual Leave Left</p>
                    <p className="mt-1 text-2xl font-bold text-blue-600">
                      {annualAvailable} days
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      {pendingLeaves} pending approval(s)
                    </p>
                  </div>
                  <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                    <p className="text-xs text-zinc-500">Latest Net Pay</p>
                    <p className="mt-1 text-2xl font-bold text-emerald-600">
                      {formatInr(data.payslips[0]?.netPay ?? 0)}
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      {data.payslips[0]?.month || "—"}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                    <p className="text-xs text-zinc-500">Team e-NPS</p>
                    <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                      {enps > 0 ? `+${enps}` : enps}
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      {data.enpsResponses.length} responses
                    </p>
                  </div>
                  <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                    <p className="text-xs text-zinc-500">Open Helpdesk Tickets</p>
                    <p className="mt-1 text-2xl font-bold text-amber-600">
                      {openTickets}
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      HR · IT · Finance queues
                    </p>
                  </div>
                </div>

                <SectionCard
                  title="Quick Launch Modules"
                  subtitle="Jump straight into any HRMS workflow"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {navItems
                      .filter((item) => item.id !== "overview")
                      .map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActiveSection(item.id)}
                          className="flex items-center justify-between rounded-xl border border-zinc-200 p-3.5 text-left transition hover:border-blue-500 hover:bg-blue-50/30 dark:border-zinc-800 dark:hover:bg-blue-950/20"
                        >
                          <div className="flex items-center gap-3">
                            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                              <i className={`pi ${item.icon} text-sm`} />
                            </span>
                            <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                              {item.label}
                            </span>
                          </div>
                          <i className="pi pi-chevron-right text-xs text-zinc-400" />
                        </button>
                      ))}
                  </div>
                </SectionCard>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <SectionCard title="Active KPI Progress">
                    <div className="space-y-3">
                      {data.kpis.slice(0, 3).map((kpi) => (
                        <PrimeProgress
                          key={kpi.id}
                          value={kpi.progressPercent}
                          label={kpi.title}
                        />
                      ))}
                    </div>
                  </SectionCard>

                  <SectionCard title="Compliance & Learning">
                    <div className="space-y-3">
                      {data.courses.slice(0, 3).map((c) => (
                        <PrimeProgress
                          key={c.id}
                          value={c.progressPercent}
                          label={`${c.title}${c.mandatory ? " (Mandatory)" : ""}`}
                        />
                      ))}
                    </div>
                  </SectionCard>
                </div>
              </div>
            )}

            {activeSection === "admin" && isAdmin && (
              <AdminConsoleModule
                data={data}
                users={users}
                currentAdminEmail={session.email}
                onRefresh={loadBootstrap}
              />
            )}
            {activeSection === "leave" && (
              <LeaveModule
                data={data}
                isAdmin={isAdmin}
                userLocation={session.location || "Telangana"}
                onRefresh={loadBootstrap}
              />
            )}
            {activeSection === "attendance" && (
              <AttendanceModule
                data={data}
                isAdmin={isAdmin}
                onRefresh={loadBootstrap}
              />
            )}
            {activeSection === "payroll" && (
              <PayrollModule
                data={data}
                users={users}
                isAdmin={isAdmin}
                onRefresh={loadBootstrap}
              />
            )}
            {activeSection === "travel" && (
              <TravelExpensesModule
                data={data}
                isAdmin={isAdmin}
                onRefresh={loadBootstrap}
              />
            )}
            {activeSection === "performance" && (
              <PerformanceModule
                data={data}
                users={users}
                isAdmin={isAdmin}
                onRefresh={loadBootstrap}
              />
            )}
            {activeSection === "lms" && (
              <LmsModule
                data={data}
                employeeName={session.fullName}
                isAdmin={isAdmin}
                onRefresh={loadBootstrap}
              />
            )}
            {activeSection === "engagement" && (
              <EngagementModule
                data={data}
                isAdmin={isAdmin}
                onRefresh={loadBootstrap}
              />
            )}
            {activeSection === "directory" && (
              <DirectoryOrgModule
                users={users}
                isAdmin={isAdmin}
                onRefresh={loadBootstrap}
              />
            )}
            {activeSection === "ticketing" && (
              <TicketingModule
                data={data}
                isAdmin={isAdmin}
                onRefresh={loadBootstrap}
              />
            )}
            {activeSection === "onboarding" && (
              <SectionCard
                title="My Profile & Onboarding Details"
                subtitle="Complete or update your personal details, dependents, and bank information"
              >
                <PostSignupOnboarding
                  fullName={session.fullName}
                  email={session.email}
                  emailVerified={session.emailVerified}
                  accountStatus={session.accountStatus}
                  checkEmployeeIdTaken={(empId) =>
                    users.some(
                      (u) =>
                        u.email.toLowerCase() !== session.email.toLowerCase() &&
                        (u.employeeId || "").trim().toLowerCase() ===
                          empId.trim().toLowerCase()
                    )
                  }
                  onSkipToDashboard={() => setActiveSection("overview")}
                  onSaveAndProceed={async (formData) => {
                    await apiFetch("/api/profile", {
                      method: "PATCH",
                      body: JSON.stringify({
                        fullName: formData.fullName,
                        employeeId: formData.employeeId,
                        dob: formData.dob,
                        address: formData.address,
                        phone: {
                          countryCode: formData.phoneCountryCode,
                          number: formData.phone,
                        },
                        emergencyContact: {
                          countryCode: formData.emergencyContactCountryCode,
                          number: formData.emergencyContactNumber,
                        },
                        dependents: formData.dependencies,
                        bankDetails: {
                          bankName: formData.bankDetails.bankName,
                          accountHolderName: formData.bankDetails.accountHolderName,
                          accountNumber: formData.bankDetails.accountNumber,
                          ifscCode: formData.bankDetails.ifscOrRoutingCode,
                        },
                      }),
                    });
                    await loadBootstrap();
                    setActiveSection("overview");
                  }}
                />
              </SectionCard>
            )}
          </div>
        </div>
      </div>
    </LocationTimeProvider>
  );
}
