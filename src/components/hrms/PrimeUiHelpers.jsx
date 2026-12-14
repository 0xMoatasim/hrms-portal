"use client";

import { Card } from "primereact/card";
import { ProgressBar } from "primereact/progressbar";
import { Tag } from "primereact/tag";

export function SectionCard({ title, subtitle, action, children }) {
  return (
    <Card className="border border-zinc-200 shadow-sm dark:border-zinc-800">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 pb-3 dark:border-zinc-800">
        <div>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {subtitle}
            </p>
          )}
        </div>
        {action}
      </div>
      <div>{children}</div>
    </Card>
  );
}

export function PrimeProgress({ value, label }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="space-y-1.5">
      {label && (
        <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
          <span>{label}</span>
          <span className="font-medium text-zinc-900 dark:text-zinc-100">
            {clamped}%
          </span>
        </div>
      )}
      <ProgressBar
        value={clamped}
        showValue={false}
        style={{ height: "8px" }}
      />
    </div>
  );
}

export function ApprovalStatusTag({ status }) {
  const severity =
    status === "Approved"
      ? "success"
      : status === "Rejected"
        ? "danger"
        : status === "Cancelled"
          ? "secondary"
          : "warning";

  return <Tag value={status} severity={severity} rounded />;
}

export function TicketStatusTag({ status }) {
  const severity =
    status === "Resolved"
      ? "success"
      : status === "In Progress"
        ? "info"
        : "warning";
  return <Tag value={status} severity={severity} rounded />;
}

export function TicketPriorityTag({ priority }) {
  const severity =
    priority === "Urgent" || priority === "High"
      ? "danger"
      : priority === "Medium"
        ? "warning"
        : "secondary";
  return <Tag value={priority} severity={severity} />;
}

export function formatUsd(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatInr(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function parseLocalDate(isoDate) {
  if (!isoDate) return null;
  const parsed = new Date(`${isoDate}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatLocalDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
