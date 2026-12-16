"use client";

import { useEffect, useState } from "react";
import { Button } from "primereact/button";
import { Calendar } from "primereact/calendar";
import { Column } from "primereact/column";
import { DataTable } from "primereact/datatable";
import { Dropdown } from "primereact/dropdown";
import { InputTextarea } from "primereact/inputtextarea";
import { Message } from "primereact/message";
import { Tag } from "primereact/tag";
import { FormField } from "@/components/FormField";
import { useLocationTime } from "@/components/hrms/LocationTimeBar";
import {
  ApprovalStatusTag,
  formatLocalDate,
  parseLocalDate,
  PrimeProgress,
  SectionCard,
} from "@/components/hrms/PrimeUiHelpers";
import { apiFetch } from "@/lib/apiClient";

const SESSION_OPTIONS = [
  { label: "Full Day", value: "Full Day" },
  { label: "Morning (Half)", value: "Morning" },
  { label: "Afternoon (Half)", value: "Afternoon" },
];

export function LeaveModule({
  data,
  isAdmin = false,
  userLocation = "Telangana",
  onRefresh,
}) {
  const { todayIso, currentYear } = useLocationTime();

  const activeLeaveTypes = (data.leaveTypes || []).filter((lt) => lt.active !== false);
  const leaveTypeOptions = activeLeaveTypes.map((lt) => ({
    label: `${lt.name} (${lt.code})${lt.isPaid ? "" : " - Unpaid"}`,
    value: lt.code,
  }));

  const [leaveTypeCode, setLeaveTypeCode] = useState(
    activeLeaveTypes[0]?.code || "CL"
  );
  const [customStartDate, setCustomStartDate] = useState(null);
  const [customEndDate, setCustomEndDate] = useState(null);
  const [startSession, setStartSession] = useState("Full Day");
  const [endSession, setEndSession] = useState("Full Day");
  const [reason, setReason] = useState("");
  const [error, setError] = useState(null);
  const [preview, setPreview] = useState(null);

  const startDate = customStartDate ?? todayIso;
  const endDate = customEndDate ?? todayIso;

  useEffect(() => {
    if (!leaveTypeCode || !startDate || !endDate) return;
    let active = true;
    apiFetch("/api/leave/preview", {
      method: "POST",
      body: JSON.stringify({
        leaveTypeCode,
        startDate,
        endDate,
        startSession,
        endSession,
      }),
    })
      .then((res) => {
        if (active) setPreview(res);
      })
      .catch(() => {
        if (active) setPreview(null);
      });
    return () => {
      active = false;
    };
  }, [leaveTypeCode, startDate, endDate, startSession, endSession]);

  async function handleApplyLeave(event) {
    event.preventDefault();
    setError(null);

    if (!startDate || !endDate) {
      setError("Select start and end dates.");
      return;
    }
    if (reason.trim().length < 4) {
      setError("Please enter a short reason.");
      return;
    }

    try {
      await apiFetch("/api/leave/requests", {
        method: "POST",
        body: JSON.stringify({
          leaveTypeCode,
          startDate,
          endDate,
          startSession,
          endSession,
          reason: reason.trim(),
        }),
      });
      setReason("");
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit leave.");
    }
  }

  async function handleStatusAction(req, nextStatus) {
    try {
      await apiFetch("/api/leave/requests", {
        method: "PATCH",
        body: JSON.stringify({ id: req.id, status: nextStatus }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    }
  }

  const holidays = data.holidays || [];

  return (
    <div className="space-y-6">
      <SectionCard
        title="Leave Balances (Ledger)"
        subtitle="Real-time balances computed from LeaveLedger transactions"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {data.leaveBalances.map((bal) => {
            const available =
              bal.available ?? Math.max(0, bal.total - bal.used - bal.pending);
            const pct =
              bal.total > 0 ? ((bal.used + bal.pending) / bal.total) * 100 : 0;
            return (
              <div
                key={bal.id}
                className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/40"
              >
                <div className="flex items-center justify-between gap-1">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {bal.leaveType}
                  </p>
                  {bal.sandwichRule && (
                    <Tag value="Sandwich" severity="warning" />
                  )}
                </div>
                <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                  {available}{" "}
                  <span className="text-xs font-normal text-zinc-500">
                    / {bal.total} {bal.unit}
                  </span>
                </p>
                <div className="mt-3">
                  <PrimeProgress value={pct} />
                </div>
                <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                  Used: {bal.used} · Pending: {bal.pending}
                </p>
              </div>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard
        title="Apply for Leave / Comp-Off / WFH"
        subtitle="Live day & regional holiday calculation powered by policy engine"
      >
        <form onSubmit={handleApplyLeave} className="space-y-4">
          {error && (
            <Message severity="error" text={error} className="w-full justify-start" />
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField id="leave-type" label="Leave Type" required>
              <Dropdown
                inputId="leave-type"
                value={leaveTypeCode}
                options={leaveTypeOptions}
                onChange={(e) => setLeaveTypeCode(e.value)}
                className="w-full"
              />
            </FormField>

            <FormField id="leave-start" label="Start Date" required>
              <Calendar
                inputId="leave-start"
                value={parseLocalDate(startDate)}
                onChange={(e) => setCustomStartDate(formatLocalDate(e.value))}
                dateFormat="yy-mm-dd"
                showIcon
                className="w-full"
                inputClassName="w-full"
              />
            </FormField>

            <FormField id="leave-end" label="End Date" required>
              <Calendar
                inputId="leave-end"
                value={parseLocalDate(endDate)}
                onChange={(e) => setCustomEndDate(formatLocalDate(e.value))}
                dateFormat="yy-mm-dd"
                showIcon
                className="w-full"
                inputClassName="w-full"
              />
            </FormField>

            <FormField id="leave-start-session" label="Start Session">
              <Dropdown
                inputId="leave-start-session"
                value={startSession}
                options={SESSION_OPTIONS}
                onChange={(e) => setStartSession(e.value)}
                className="w-full"
              />
            </FormField>

            <FormField id="leave-end-session" label="End Session">
              <Dropdown
                inputId="leave-end-session"
                value={endSession}
                options={SESSION_OPTIONS}
                onChange={(e) => setEndSession(e.value)}
                className="w-full"
              />
            </FormField>
          </div>

          {preview && (
            <div
              className={`rounded-xl border p-3 text-xs ${
                preview.valid
                  ? "border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200"
                  : "border-amber-200 bg-amber-50/70 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                <span>
                  Working Days: {preview.workingDays} · Available:{" "}
                  {preview.availableBalance} day(s)
                </span>
                <span>
                  Location: {preview.userLocation} · Skipped Weekends:{" "}
                  {preview.skippedWeekends}
                </span>
              </div>
              {preview.skippedHolidays?.length > 0 && (
                <p className="mt-1">
                  Skipped Regional Holidays:{" "}
                  {preview.skippedHolidays
                    .map((h) => `${h.name} (${h.date})`)
                    .join(", ")}
                </p>
              )}
              {preview.errors?.length > 0 && (
                <ul className="mt-1 list-inside list-disc text-red-700 dark:text-red-300">
                  {preview.errors.map((err) => (
                    <li key={err}>{err}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <FormField id="leave-reason" label="Reason / Handover Notes" required>
            <InputTextarea
              id="leave-reason"
              rows={2}
              placeholder="Briefly describe the reason or backup owner..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full"
            />
          </FormField>

          <Button
            type="submit"
            label={`Submit Request (${preview?.workingDays ?? 1} working day(s))`}
            icon="pi pi-send"
            disabled={preview ? !preview.valid : false}
          />
        </form>
      </SectionCard>

      <SectionCard
        title={`Regional Holiday Calendar (${currentYear})`}
        subtitle={`Filtered for your assigned location: ${userLocation}`}
        action={<Tag value={`Location: ${userLocation}`} severity="info" rounded />}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {holidays.map((hol) => (
            <div
              key={hol.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 px-4 py-3 dark:border-zinc-800"
            >
              <div>
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {hol.name}
                </p>
                <p className="mt-0.5 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                  {hol.date}
                </p>
              </div>
              <Tag
                value={hol.type}
                severity={hol.type === "Public" ? "info" : "secondary"}
              />
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Track Approvals & Request History"
        subtitle={
          isAdmin
            ? "Approve, reject, or manage employee leave requests"
            : "Track approval workflow or cancel your pending requests"
        }
      >
        <DataTable
          value={data.leaveRequests}
          dataKey="id"
          responsiveLayout="scroll"
          emptyMessage="No leave requests submitted yet."
          size="small"
        >
          <Column
            header="Employee & Type"
            body={(req) => (
              <div>
                <p className="font-medium text-zinc-900 dark:text-zinc-100">
                  {req.employeeName} · {req.leaveType}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {req.reason}
                </p>
              </div>
            )}
          />
          <Column
            header="Dates"
            body={(req) => (
              <span className="text-xs">
                {req.startDate} → {req.endDate}
              </span>
            )}
          />
          <Column field="days" header="Days" />
          <Column field="approver" header="Approver" />
          <Column
            header="Status"
            body={(req) => <ApprovalStatusTag status={req.status} />}
          />
          <Column
            header="Actions"
            body={(req) =>
              req.status === "Pending" ? (
                <div className="flex flex-wrap gap-1.5">
                  {isAdmin && (
                    <>
                      <Button
                        type="button"
                        label="Approve"
                        size="small"
                        severity="success"
                        outlined
                        onClick={() => handleStatusAction(req, "Approved")}
                      />
                      <Button
                        type="button"
                        label="Reject"
                        size="small"
                        severity="danger"
                        outlined
                        onClick={() => handleStatusAction(req, "Rejected")}
                      />
                    </>
                  )}
                  <Button
                    type="button"
                    label="Cancel"
                    size="small"
                    severity="secondary"
                    text
                    onClick={() => handleStatusAction(req, "Cancelled")}
                  />
                </div>
              ) : (
                <span className="text-xs text-zinc-400">Completed</span>
              )
            }
          />
        </DataTable>
      </SectionCard>
    </div>
  );
}
