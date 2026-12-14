"use client";

import { useState } from "react";
import { Button } from "primereact/button";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { InputTextarea } from "primereact/inputtextarea";
import { Tag } from "primereact/tag";
import { PrimeProgress, SectionCard } from "@/components/hrms/PrimeUiHelpers";
import { apiFetch } from "@/lib/apiClient";
import { computeEnpsScore } from "@/lib/hrmsStore";

export function EngagementModule({ data, isAdmin = false, onRefresh }) {
  const [recipient, setRecipient] = useState("");
  const [selectedBadge, setSelectedBadge] = useState(
    data.badges[0]?.name ?? "Customer Champion"
  );
  const [kudosMessage, setKudosMessage] = useState("");

  const [enpsScoreInput, setEnpsScoreInput] = useState(9);
  const [enpsComment, setEnpsComment] = useState("");

  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptionsText, setPollOptionsText] = useState(
    "Option A, Option B, Option C"
  );

  const enpsStats = computeEnpsScore(data.enpsResponses.map((r) => r.score));
  const totalRewardPoints = data.recognitions.reduce(
    (sum, rec) => sum + rec.points,
    0
  );

  const badgeOptions = data.badges.map((b) => ({
    label: `${b.name} (+${b.points} pts)`,
    value: b.name,
  }));

  async function handleSendRecognition(event) {
    event.preventDefault();
    if (!recipient.trim() || !kudosMessage.trim()) return;
    const badgeObj = data.badges.find((b) => b.name === selectedBadge);
    await apiFetch("/api/engagement", {
      method: "POST",
      body: JSON.stringify({
        kind: "kudos",
        toName: recipient.trim(),
        badge: selectedBadge,
        points: badgeObj?.points ?? 100,
        message: kudosMessage.trim(),
      }),
    });
    setRecipient("");
    setKudosMessage("");
    await onRefresh();
  }

  async function handleVoteSurvey(pollId, optionId) {
    await apiFetch("/api/engagement", {
      method: "PATCH",
      body: JSON.stringify({ kind: "vote", pollId, optionId }),
    });
    await onRefresh();
  }

  async function handleClosePoll(pollId) {
    await apiFetch("/api/engagement", {
      method: "PATCH",
      body: JSON.stringify({ kind: "closePoll", pollId }),
    });
    await onRefresh();
  }

  async function handleCreatePoll(event) {
    event.preventDefault();
    const options = pollOptionsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!pollQuestion.trim() || options.length < 2) return;
    await apiFetch("/api/engagement", {
      method: "POST",
      body: JSON.stringify({
        kind: "poll",
        question: pollQuestion.trim(),
        options,
      }),
    });
    setPollQuestion("");
    await onRefresh();
  }

  async function handleSubmitEnps(event) {
    event.preventDefault();
    await apiFetch("/api/engagement", {
      method: "POST",
      body: JSON.stringify({
        kind: "enps",
        score: enpsScoreInput,
        comment: enpsComment.trim() || "Pulse submitted",
      }),
    });
    setEnpsComment("");
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SectionCard
            title="Recognition & Rewards Feed"
            subtitle={`Total peer reward points issued: ${totalRewardPoints} pts`}
          >
            <form onSubmit={handleSendRecognition} className="mb-5 space-y-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <InputText
                  placeholder="Recognize colleague (e.g. Priya Nair)"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  className="w-full"
                />
                <Dropdown
                  aria-label="Select recognition badge"
                  value={selectedBadge}
                  options={badgeOptions}
                  onChange={(e) => setSelectedBadge(e.value)}
                  className="w-full"
                />
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <InputText
                  placeholder="Write an appreciation note..."
                  value={kudosMessage}
                  onChange={(e) => setKudosMessage(e.target.value)}
                  className="min-w-0 flex-1"
                />
                <Button
                  type="submit"
                  label="Send Kudos"
                  icon="pi pi-heart"
                  size="small"
                  className="shrink-0"
                />
              </div>
            </form>

            <div className="space-y-3">
              {data.recognitions.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-xl border border-zinc-200 p-3.5 text-xs dark:border-zinc-800"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {rec.fromName} recognized {rec.toName}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Tag value={rec.badge} severity="info" />
                      <Tag value={`+${rec.points} pts`} severity="success" rounded />
                    </div>
                  </div>
                  <p className="mt-1.5 text-zinc-600 dark:text-zinc-300">
                    {rec.message}
                  </p>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>

        <div className="lg:col-span-5">
          <SectionCard
            title="Achievement Badges"
            subtitle="Company culture & milestone badges"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {data.badges.map((badge) => (
                <div
                  key={badge.id}
                  className="rounded-xl border border-zinc-200 p-3.5 dark:border-zinc-800"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                      <i className={`pi ${badge.icon} text-sm`} />
                    </span>
                    <Tag value={`+${badge.points} pts`} severity="secondary" />
                  </div>
                  <p className="mt-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {badge.name}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                    {badge.description}
                  </p>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <SectionCard
            title="Surveys & Live Polls"
            subtitle="Vote in active workplace polls"
          >
            {isAdmin && (
              <form
                onSubmit={handleCreatePoll}
                className="mb-4 space-y-2 border-b border-zinc-200 pb-4 dark:border-zinc-800"
              >
                <InputText
                  placeholder="New Poll Question"
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  className="w-full"
                />
                <div className="flex gap-2">
                  <InputText
                    placeholder="Comma-separated options"
                    value={pollOptionsText}
                    onChange={(e) => setPollOptionsText(e.target.value)}
                    className="min-w-0 flex-1"
                  />
                  <Button type="submit" label="Create Poll" size="small" className="shrink-0" />
                </div>
              </form>
            )}

            <div className="space-y-5">
              {data.surveys.map((survey) => {
                const totalVotes = survey.options.reduce(
                  (acc, opt) => acc + opt.votes,
                  0
                );
                return (
                  <div
                    key={survey.id}
                    className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
                  >
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {survey.question}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="shrink-0 text-[11px] text-zinc-500">
                          {survey.closed ? "Closed" : `Closes ${survey.closesOn}`}
                        </span>
                        {isAdmin && !survey.closed && (
                          <Button
                            type="button"
                            label="Close"
                            size="small"
                            severity="secondary"
                            outlined
                            onClick={() => handleClosePoll(survey.id)}
                          />
                        )}
                      </div>
                    </div>
                    <div className="space-y-2.5">
                      {survey.options.map((opt) => {
                        const pct =
                          totalVotes > 0 ? (opt.votes / totalVotes) * 100 : 0;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={survey.closed || survey.hasVoted}
                            onClick={() => handleVoteSurvey(survey.id, opt.id)}
                            className="block w-full rounded-lg border border-zinc-200 p-2.5 text-left transition hover:bg-zinc-50 disabled:cursor-default dark:border-zinc-800 dark:hover:bg-zinc-900"
                          >
                            <PrimeProgress
                              value={pct}
                              label={`${opt.label} (${opt.votes})`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionCard>
        </div>

        <div className="lg:col-span-6">
          <SectionCard
            title="Employee Net Promoter Score (e-NPS)"
            subtitle="How likely are you to recommend working here?"
            action={
              <Tag
                value={`e-NPS: ${enpsStats.enps > 0 ? `+${enpsStats.enps}` : enpsStats.enps}`}
                severity={
                  enpsStats.enps >= 30
                    ? "success"
                    : enpsStats.enps >= 0
                      ? "info"
                      : "danger"
                }
                rounded
              />
            }
          >
            <div className="mb-4 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-emerald-50 p-3 dark:bg-emerald-950/40">
                <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                  Promoters (9–10)
                </p>
                <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
                  {enpsStats.promotersPct}%
                </p>
              </div>
              <div className="rounded-lg bg-zinc-100 p-3 dark:bg-zinc-900">
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                  Passives (7–8)
                </p>
                <p className="text-lg font-bold text-zinc-800 dark:text-zinc-200">
                  {enpsStats.passivesPct}%
                </p>
              </div>
              <div className="rounded-lg bg-red-50 p-3 dark:bg-red-950/40">
                <p className="text-[11px] text-red-700 dark:text-red-300">
                  Detractors (0–6)
                </p>
                <p className="text-lg font-bold text-red-700 dark:text-red-300">
                  {enpsStats.detractorsPct}%
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitEnps} className="space-y-4">
              <div>
                <p className="mb-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Select Score (0 = Not likely, 10 = Extremely likely)
                </p>
                <div className="grid grid-cols-11 gap-1.5">
                  {Array.from({ length: 11 }, (_, n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setEnpsScoreInput(n)}
                      className={`rounded-md py-1.5 text-xs font-semibold transition ${
                        enpsScoreInput === n
                          ? "bg-blue-600 text-white"
                          : "border border-zinc-200 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <InputTextarea
                  rows={2}
                  placeholder="Optional pulse feedback comment..."
                  value={enpsComment}
                  onChange={(e) => setEnpsComment(e.target.value)}
                  className="w-full"
                />
                <Button
                  type="submit"
                  label={`Submit e-NPS Pulse (${enpsScoreInput}/10)`}
                  size="small"
                  className="w-full"
                />
              </div>
            </form>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
