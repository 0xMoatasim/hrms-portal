"use client";

import { useState } from "react";
import { Button } from "primereact/button";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { InputTextarea } from "primereact/inputtextarea";
import { Tag } from "primereact/tag";
import { FormField } from "@/components/FormField";
import { useLocationTime } from "@/components/hrms/LocationTimeBar";
import { PrimeProgress, SectionCard } from "@/components/hrms/PrimeUiHelpers";
import { apiFetch } from "@/lib/apiClient";

const KPI_CATEGORY_OPTIONS = [
  { label: "Delivery", value: "Delivery" },
  { label: "Quality", value: "Quality" },
  { label: "Collaboration", value: "Collaboration" },
  { label: "Growth", value: "Growth" },
];

const FEEDBACK_KIND_OPTIONS = [
  { label: "Praise", value: "Praise" },
  { label: "Coaching", value: "Coaching" },
  { label: "Check-in", value: "Check-in" },
];

export function PerformanceModule({
  data,
  users = [],
  isAdmin = false,
  onRefresh,
}) {
  const { currentYear } = useLocationTime();
  const [cycle, setCycle] = useState("Annual");

  const [kpiTitle, setKpiTitle] = useState("");
  const [kpiTarget, setKpiTarget] = useState("");
  const [kpiCategory, setKpiCategory] = useState("Delivery");
  const [kpiAssigneeId, setKpiAssigneeId] = useState("");

  const [fbTo, setFbTo] = useState("");
  const [fbKind, setFbKind] = useState("Praise");
  const [fbMessage, setFbMessage] = useState("");

  const [reviewType, setReviewType] = useState(isAdmin ? "Manager" : "Self");
  const [targetUserId, setTargetUserId] = useState(users[0]?.id ?? "");
  const [selfRating, setSelfRating] = useState(4);
  const [selfSummary, setSelfSummary] = useState("");

  const assigneeOptions = [
    { label: "All Employees", value: "" },
    ...users.map((u) => ({ label: u.fullName, value: u.id })),
  ];

  async function handleAddKpi(event) {
    event.preventDefault();
    if (!kpiTitle.trim() || !kpiTarget.trim()) return;
    const assignedUser = users.find((u) => u.id === kpiAssigneeId);
    await apiFetch("/api/performance", {
      method: "POST",
      body: JSON.stringify({
        kind: "kpi",
        userId: kpiAssigneeId || undefined,
        assignedToName: assignedUser ? assignedUser.fullName : "All Employees",
        title: kpiTitle.trim(),
        category: kpiCategory,
        metricTarget: kpiTarget.trim(),
        dueDate: `${currentYear}-12-31`,
      }),
    });
    setKpiTitle("");
    setKpiTarget("");
    await onRefresh();
  }

  async function handleKpiProgressChange(kpiId, progress) {
    await apiFetch("/api/performance", {
      method: "PATCH",
      body: JSON.stringify({ id: kpiId, progressPercent: progress }),
    });
    await onRefresh();
  }

  async function handleAddFeedback(event) {
    event.preventDefault();
    if (!fbTo.trim() || !fbMessage.trim()) return;
    await apiFetch("/api/performance", {
      method: "POST",
      body: JSON.stringify({
        kind: "feedback",
        toName: fbTo.trim(),
        feedbackKind: fbKind,
        message: fbMessage.trim(),
      }),
    });
    setFbTo("");
    setFbMessage("");
    await onRefresh();
  }

  async function handleSubmitAppraisal(event) {
    event.preventDefault();
    if (!selfSummary.trim()) return;
    await apiFetch("/api/performance", {
      method: "POST",
      body: JSON.stringify({
        kind: "appraisal",
        cycle,
        reviewerType: isAdmin ? reviewType : "Self",
        targetUserId: isAdmin && reviewType === "Manager" ? targetUserId : undefined,
        rating: selfRating,
        summary: selfSummary.trim(),
      }),
    });
    setSelfSummary("");
    await onRefresh();
  }

  const cycleReviews = data.appraisals.filter((a) => a.cycle === cycle);

  return (
    <div className="space-y-6">
      <SectionCard
        title="Goals & KPIs"
        subtitle="Track key performance indicators and update progress"
      >
        <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          {data.kpis.map((kpi) => (
            <div
              key={kpi.id}
              className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <div className="flex items-start justify-between gap-2">
                <Tag value={`${kpi.category} · ${kpi.weightPercent}%`} severity="info" />
                <Tag
                  value={kpi.status}
                  severity={
                    kpi.status === "Completed"
                      ? "success"
                      : kpi.status === "At Risk"
                        ? "danger"
                        : "info"
                  }
                  rounded
                />
              </div>
              <h4 className="mt-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {kpi.title}
              </h4>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Target: {kpi.metricTarget}
              </p>
              <div className="mt-3">
                <PrimeProgress value={kpi.progressPercent} label="Progress" />
              </div>
              <input
                type="range"
                aria-label={`Progress for ${kpi.title}`}
                min={0}
                max={100}
                step={5}
                value={kpi.progressPercent}
                onChange={(e) =>
                  handleKpiProgressChange(kpi.id, Number(e.target.value))
                }
                className="mt-2 w-full accent-blue-600"
              />
            </div>
          ))}
        </div>

        {isAdmin && (
          <form
            onSubmit={handleAddKpi}
            className="grid grid-cols-1 gap-3 border-t border-zinc-200 pt-4 sm:grid-cols-12 dark:border-zinc-800"
          >
            <div className="sm:col-span-3">
              <InputText
                placeholder="New KPI Goal Title"
                value={kpiTitle}
                onChange={(e) => setKpiTitle(e.target.value)}
                className="w-full"
              />
            </div>
            <div className="sm:col-span-3">
              <InputText
                placeholder="Success Metric / Target"
                value={kpiTarget}
                onChange={(e) => setKpiTarget(e.target.value)}
                className="w-full"
              />
            </div>
            <div className="sm:col-span-2">
              <Dropdown
                aria-label="KPI category"
                value={kpiCategory}
                options={KPI_CATEGORY_OPTIONS}
                onChange={(e) => setKpiCategory(e.value)}
                className="w-full"
              />
            </div>
            <div className="sm:col-span-2">
              <Dropdown
                aria-label="Assign KPI"
                value={kpiAssigneeId}
                options={assigneeOptions}
                onChange={(e) => setKpiAssigneeId(e.value)}
                className="w-full"
              />
            </div>
            <div className="sm:col-span-2">
              <Button
                type="submit"
                label="Assign KPI"
                icon="pi pi-plus"
                className="w-full"
              />
            </div>
          </form>
        )}
      </SectionCard>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionCard
            title="Continuous Feedback"
            subtitle="Real-time praise, coaching, and check-ins"
          >
            <form onSubmit={handleAddFeedback} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <InputText
                  placeholder="Colleague Name"
                  value={fbTo}
                  onChange={(e) => setFbTo(e.target.value)}
                  className="w-full"
                />
                <Dropdown
                  aria-label="Feedback kind"
                  value={fbKind}
                  options={FEEDBACK_KIND_OPTIONS}
                  onChange={(e) => setFbKind(e.value)}
                  className="w-full"
                />
              </div>
              <InputTextarea
                rows={2}
                placeholder="Share constructive feedback or recognition..."
                value={fbMessage}
                onChange={(e) => setFbMessage(e.target.value)}
                className="w-full"
              />
              <Button
                type="submit"
                label="Send Feedback"
                icon="pi pi-send"
                size="small"
                className="w-full"
              />
            </form>

            <div className="mt-4 space-y-2.5 border-t border-zinc-200 pt-4 dark:border-zinc-800">
              {data.feedback.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-zinc-200 p-3 text-xs dark:border-zinc-800"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {item.fromName} → {item.toName}
                    </span>
                    <Tag value={item.kind} severity="info" />
                  </div>
                  <p className="mt-1 text-zinc-600 dark:text-zinc-300">
                    {item.message}
                  </p>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>

        <div className="lg:col-span-7">
          <SectionCard
            title="Mid-Year & Annual Appraisals"
            subtitle="Self, peer, and manager performance reviews"
            action={
              <div className="flex gap-1.5">
                {["Mid-Year", "Annual"].map((c) => (
                  <Button
                    key={c}
                    type="button"
                    label={`${c} ${currentYear}`}
                    size="small"
                    outlined={cycle !== c}
                    onClick={() => setCycle(c)}
                  />
                ))}
              </div>
            }
          >
            <div className="space-y-3">
              {cycleReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl border border-zinc-200 p-3.5 text-xs dark:border-zinc-800"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {rev.reviewerName}
                      </span>
                      <Tag value={`${rev.reviewerType} Review`} severity="secondary" />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-amber-600">
                        {"★".repeat(rev.rating)}
                        {"☆".repeat(5 - rev.rating)} ({rev.rating}/5)
                      </span>
                      <Tag
                        value={rev.status}
                        severity={rev.status === "Submitted" ? "success" : "warning"}
                        rounded
                      />
                    </div>
                  </div>
                  <p className="mt-1.5 text-zinc-600 dark:text-zinc-300">
                    {rev.summary}
                  </p>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSubmitAppraisal}
              className="mt-5 space-y-3 border-t border-zinc-200 pt-4 dark:border-zinc-800"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Submit {cycle} {currentYear}{" "}
                  {isAdmin && reviewType === "Manager"
                    ? "Manager Review"
                    : "Self-Assessment"}
                </p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setSelfRating(star)}
                      className={`text-base ${
                        star <= selfRating ? "text-amber-500" : "text-zinc-300"
                      }`}
                      aria-label={`Rate ${star} of 5`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              {isAdmin && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Dropdown
                    value={reviewType}
                    options={[
                      { label: "Manager Review", value: "Manager" },
                      { label: "Self-Assessment", value: "Self" },
                    ]}
                    onChange={(e) => setReviewType(e.value)}
                    className="w-full"
                  />
                  {reviewType === "Manager" && (
                    <Dropdown
                      value={targetUserId}
                      options={users.map((u) => ({ label: u.fullName, value: u.id }))}
                      onChange={(e) => setTargetUserId(e.value)}
                      placeholder="Select employee"
                      className="w-full"
                    />
                  )}
                </div>
              )}

              <FormField id="self-summary" label="Review Summary" required>
                <InputTextarea
                  id="self-summary"
                  rows={2}
                  placeholder="Summarize key achievements and growth areas..."
                  value={selfSummary}
                  onChange={(e) => setSelfSummary(e.target.value)}
                  className="w-full"
                />
              </FormField>
              <Button
                type="submit"
                label={`Submit ${cycle} ${currentYear} Review`}
                size="small"
              />
            </form>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
