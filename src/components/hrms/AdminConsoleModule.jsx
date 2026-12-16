"use client";

import { useState } from "react";
import { Button } from "primereact/button";
import { Column } from "primereact/column";
import { DataTable } from "primereact/datatable";
import { Dropdown } from "primereact/dropdown";
import { Message } from "primereact/message";
import { TabPanel, TabView } from "primereact/tabview";
import { Tag } from "primereact/tag";
import { LeaveConfigPanel } from "@/components/hrms/LeaveConfigPanel";
import {
  ApprovalStatusTag,
  formatInr,
  formatUsd,
  SectionCard,
} from "@/components/hrms/PrimeUiHelpers";
import { apiFetch } from "@/lib/apiClient";

const USER_LOCATION_OPTIONS = [
  { label: "Telangana", value: "Telangana" },
  { label: "Maharashtra", value: "Maharashtra" },
  { label: "Karnataka", value: "Karnataka" },
  { label: "Delhi", value: "Delhi" },
  { label: "Remote", value: "Remote" },
];

export function AdminConsoleModule({
  data,
  users,
  currentAdminEmail,
  onRefresh,
}) {
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState(0);

  const pendingLeaves = data.leaveRequests.filter((r) => r.status === "Pending");
  const pendingExpenses = data.expenseClaims.filter((c) => c.status === "Pending");
  const openTickets = data.tickets.filter((t) => t.status !== "Resolved");

  async function runAction(fn) {
    setError(null);
    try {
      await fn();
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <Message severity="error" text={error} className="w-full justify-start" />
      )}

      <TabView activeIndex={activeTab} onTabChange={(e) => setActiveTab(e.index)}>
        <TabPanel header="Overview & User Management" leftIcon="pi pi-shield mr-2">
          <div className="space-y-6 pt-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs text-zinc-500">Total Employees</p>
          <p className="mt-1 text-2xl font-bold text-blue-600">{users.length}</p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs text-zinc-500">Pending Leaves</p>
          <p className="mt-1 text-2xl font-bold text-amber-600">{pendingLeaves.length}</p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs text-zinc-500">Pending Expenses</p>
          <p className="mt-1 text-2xl font-bold text-purple-600">{pendingExpenses.length}</p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs text-zinc-500">Open Tickets</p>
          <p className="mt-1 text-2xl font-bold text-rose-600">{openTickets.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard
          title="Quick Leave Approvals"
          subtitle="Approve or reject pending employee leave requests"
        >
          {pendingLeaves.length === 0 ? (
            <p className="text-xs text-zinc-500">No pending leave requests.</p>
          ) : (
            <div className="space-y-2.5">
              {pendingLeaves.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 p-3 text-xs dark:border-zinc-800"
                >
                  <div>
                    <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {req.employeeName} · {req.leaveType} ({req.days}d)
                    </p>
                    <p className="text-zinc-500">
                      {req.startDate} → {req.endDate}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <Button
                      type="button"
                      label="Approve"
                      size="small"
                      severity="success"
                      outlined
                      onClick={() =>
                        runAction(() =>
                          apiFetch("/api/leaves", {
                            method: "PATCH",
                            body: JSON.stringify({ id: req.id, status: "Approved" }),
                          })
                        )
                      }
                    />
                    <Button
                      type="button"
                      label="Reject"
                      size="small"
                      severity="danger"
                      outlined
                      onClick={() =>
                        runAction(() =>
                          apiFetch("/api/leaves", {
                            method: "PATCH",
                            body: JSON.stringify({ id: req.id, status: "Rejected" }),
                          })
                        )
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Quick Expense Approvals"
          subtitle="Review pending reimbursement claims"
        >
          {pendingExpenses.length === 0 ? (
            <p className="text-xs text-zinc-500">No pending expense claims.</p>
          ) : (
            <div className="space-y-2.5">
              {pendingExpenses.map((claim) => (
                <div
                  key={claim.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 p-3 text-xs dark:border-zinc-800"
                >
                  <div>
                    <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {claim.employeeName} · {claim.title} ({formatUsd(claim.amount)})
                    </p>
                    <p className="text-zinc-500">
                      {claim.category} · {claim.merchant}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <ApprovalStatusTag status={claim.status} />
                    <Button
                      type="button"
                      label="Approve"
                      size="small"
                      severity="success"
                      outlined
                      onClick={() =>
                        runAction(() =>
                          apiFetch("/api/expenses", {
                            method: "PATCH",
                            body: JSON.stringify({ id: claim.id, status: "Approved" }),
                          })
                        )
                      }
                    />
                    <Button
                      type="button"
                      label="Reject"
                      size="small"
                      severity="danger"
                      outlined
                      onClick={() =>
                        runAction(() =>
                          apiFetch("/api/expenses", {
                            method: "PATCH",
                            body: JSON.stringify({ id: claim.id, status: "Rejected" }),
                          })
                        )
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="User Management & RBAC Controls"
        subtitle="Promote/demote roles, toggle ACTIVE/INACTIVE status, or remove users"
      >
        <DataTable value={users} dataKey="id" responsiveLayout="scroll" size="small">
          <Column field="employeeId" header="ID" />
          <Column field="fullName" header="Name" />
          <Column field="email" header="Work Email" />
          <Column
            header="Location"
            body={(u) => (
              <Dropdown
                value={u.location || "Telangana"}
                options={USER_LOCATION_OPTIONS}
                onChange={(e) =>
                  runAction(() =>
                    apiFetch(`/api/users/${u.id}`, {
                      method: "PATCH",
                      body: JSON.stringify({ location: e.value }),
                    })
                  )
                }
                className="w-36"
              />
            )}
          />
          <Column
            header="Salary"
            body={(u) => (u.annualSalary ? formatInr(u.annualSalary) : "—")}
          />
          <Column
            header="Role"
            body={(u) => (
              <Tag
                value={u.role === "admin" ? "ADMIN" : "EMPLOYEE"}
                icon={u.role === "admin" ? "pi pi-shield" : "pi pi-user"}
                severity={u.role === "admin" ? "warning" : "info"}
              />
            )}
          />
          <Column
            header="Status"
            body={(u) => (
              <Tag
                value={u.status}
                severity={u.status === "ACTIVE" ? "success" : "secondary"}
                rounded
              />
            )}
          />
          <Column
            header="Actions"
            body={(u) => {
              const isSelf =
                u.email.toLowerCase() === currentAdminEmail.toLowerCase();
              return (
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    label={u.role === "admin" ? "Demote" : "Make Admin"}
                    size="small"
                    outlined
                    disabled={isSelf}
                    onClick={() =>
                      runAction(() =>
                        apiFetch(`/api/users/${u.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({
                            role: u.role === "admin" ? "employee" : "admin",
                          }),
                        })
                      )
                    }
                  />
                  <Button
                    type="button"
                    label={u.status === "ACTIVE" ? "Deactivate" : "Activate"}
                    size="small"
                    severity="secondary"
                    outlined
                    disabled={isSelf}
                    onClick={() =>
                      runAction(() =>
                        apiFetch(`/api/users/${u.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({
                            status: u.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
                          }),
                        })
                      )
                    }
                  />
                  <Button
                    type="button"
                    label="Delete"
                    size="small"
                    severity="danger"
                    outlined
                    disabled={isSelf}
                    onClick={() =>
                      runAction(() =>
                        apiFetch(`/api/users/${u.id}`, { method: "DELETE" })
                      )
                    }
                  />
                </div>
              );
            }}
          />
        </DataTable>
      </SectionCard>
          </div>
        </TabPanel>

        <TabPanel header="Leave Configuration" leftIcon="pi pi-sliders-h mr-2">
          <div className="pt-2">
            <LeaveConfigPanel
              leaveTypes={data.leaveTypes || []}
              holidays={data.allHolidays || data.holidays || []}
              onRefresh={onRefresh}
            />
          </div>
        </TabPanel>
      </TabView>
    </div>
  );
}
