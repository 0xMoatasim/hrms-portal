"use client";

import { useState } from "react";
import { Button } from "primereact/button";
import { Calendar } from "primereact/calendar";
import { Column } from "primereact/column";
import { DataTable } from "primereact/datatable";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { InputTextarea } from "primereact/inputtextarea";
import { Message } from "primereact/message";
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

const LEAVE_TYPE_OPTIONS = [
  { label: "Annual Leave", value: "Annual Leave" },
  { label: "Sick Leave", value: "Sick Leave" },
  { label: "Casual Leave", value: "Casual Leave" },
  { label: "Comp-Off", value: "Comp-Off" },
  { label: "WFH", value: "WFH" },
];

const HOLIDAY_TYPE_OPTIONS = [
  { label: "Public", value: "Public" },
  { label: "Optional", value: "Optional" },
];

function computeDaysInclusive(start, end) {
  if (!start || !end) return 1;
  const diffMs = new Date(end).getTime() - new Date(start).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 1;
  return Math.floor(diffMs / 86400000) + 1;
}

export function LeaveModule({ data, isAdmin = false, onRefresh }) {
  const { todayIso, currentYear, locationLabel } = useLocationTime();

  const [leaveType, setLeaveType] = useState("Annual Leave");
  const [customStartDate, setCustomStartDate] = useState(null);
  const [customEndDate, setCustomEndDate] = useState(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState(null);

  const [holidayName, setHolidayName] = useState("");
  const [holidayDate, setHolidayDate] = useState("");
  const [holidayType, setHolidayType] = useState("Public");

  const startDate = customStartDate ?? todayIso;
  const endDate = customEndDate ?? todayIso;

  async function handleApplyLeave(event) {
    event.preventDefault();
    setError(null);

    if (!startDate || !endDate) {
      setError("Select start and end dates.");
      return;
    }
    if (endDate < startDate) {
      setError("End date cannot be earlier than start date.");
      return;
    }
    if (reason.trim().length < 4) {
      setError("Please enter a short reason.");
      return;
    }

    try {
      await apiFetch("/api/leaves", {
        method: "POST",
        body: JSON.stringify({
          leaveType,
          startDate,
          endDate,
          days: computeDaysInclusive(startDate, endDate),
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
      await apiFetch("/api/leaves", {
        method: "PATCH",
        body: JSON.stringify({ id: req.id, status: nextStatus }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    }
  }

  async function handleAddHoliday(event) {
    event.preventDefault();
    if (!holidayName.trim() || !holidayDate) return;
    try {
      await apiFetch("/api/holidays", {
        method: "POST",
        body: JSON.stringify({
          name: holidayName.trim(),
          date: holidayDate,
          type: holidayType,
          region: locationLabel,
        }),
      });
      setHolidayName("");
      setHolidayDate("");
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add holiday.");
    }
  }

  async function handleDeleteHoliday(id) {
    try {
      await apiFetch(`/api/holidays?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove holiday.");
    }
  }

  const holidays = data.holidays || [];

  return (
    <div className="space-y-6">
      <SectionCard
        title="Leave, Comp-Off & WFH Balances"
        subtitle="Real-time quota utilization across categories"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {data.leaveBalances.map((bal) => {
            const available = Math.max(0, bal.total - bal.used - bal.pending);
            const pct =
              bal.total > 0 ? ((bal.used + bal.pending) / bal.total) * 100 : 0;
            return (
              <div
                key={bal.id}
                className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/40"
              >
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  {bal.leaveType}
                </p>
                <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                  {available}{" "}
                  <span className="text-xs font-normal text-zinc-500">
                    / {bal.total} {bal.unit} left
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
        subtitle="Submit a new time-off or remote work request"
      >
        <form onSubmit={handleApplyLeave} className="space-y-4">
          {error && <Message severity="error" text={error} className="w-full justify-start" />}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField id="leave-type" label="Request Type" required>
              <Dropdown
                inputId="leave-type"
                value={leaveType}
                options={LEAVE_TYPE_OPTIONS}
                onChange={(e) => setLeaveType(e.value)}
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
          </div>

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
            label={`Submit ${leaveType} Request (${computeDaysInclusive(startDate, endDate)} day(s))`}
            icon="pi pi-send"
          />
        </form>
      </SectionCard>

      <SectionCard
        title={`Holiday Calendar (${currentYear})`}
        subtitle={`Regional holidays synced for ${locationLabel}`}
      >
        {isAdmin && (
          <form
            onSubmit={handleAddHoliday}
            className="mb-4 grid grid-cols-1 gap-3 border-b border-zinc-200 pb-4 sm:grid-cols-12 dark:border-zinc-800"
          >
            <div className="sm:col-span-5">
              <InputText
                placeholder="Holiday Name"
                value={holidayName}
                onChange={(e) => setHolidayName(e.target.value)}
                className="w-full"
              />
            </div>
            <div className="sm:col-span-3">
              <Calendar
                value={parseLocalDate(holidayDate)}
                onChange={(e) => setHolidayDate(formatLocalDate(e.value))}
                dateFormat="yy-mm-dd"
                placeholder="YYYY-MM-DD"
                showIcon
                className="w-full"
                inputClassName="w-full"
              />
            </div>
            <div className="sm:col-span-2">
              <Dropdown
                value={holidayType}
                options={HOLIDAY_TYPE_OPTIONS}
                onChange={(e) => setHolidayType(e.value)}
                className="w-full"
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" label="Add" icon="pi pi-plus" className="w-full" />
            </div>
          </form>
        )}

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
              <div className="flex items-center gap-1.5">
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                  {hol.type}
                </span>
                {isAdmin && (
                  <Button
                    type="button"
                    icon="pi pi-trash"
                    size="small"
                    severity="danger"
                    text
                    aria-label={`Remove ${hol.name}`}
                    onClick={() => handleDeleteHoliday(hol.id)}
                  />
                )}
              </div>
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
