"use client";

import { useState } from "react";
import { Button } from "primereact/button";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { InputTextarea } from "primereact/inputtextarea";
import { Message } from "primereact/message";
import { Tag } from "primereact/tag";
import { FormField } from "@/components/FormField";
import {
  SectionCard,
  TicketPriorityTag,
  TicketStatusTag,
} from "@/components/hrms/PrimeUiHelpers";
import { apiFetch } from "@/lib/apiClient";

const DEPARTMENT_OPTIONS = [
  { label: "HR", value: "HR" },
  { label: "IT", value: "IT" },
  { label: "Finance", value: "Finance" },
];

const PRIORITY_OPTIONS = [
  { label: "Low (48h SLA)", value: "Low" },
  { label: "Medium (24h SLA)", value: "Medium" },
  { label: "High (8h SLA)", value: "High" },
  { label: "Urgent (2h SLA)", value: "Urgent" },
];

export function TicketingModule({ data, isAdmin = false, onRefresh }) {
  const [deptFilter, setDeptFilter] = useState("All");
  const [selectedTicketId, setSelectedTicketId] = useState(
    data.tickets[0]?.id ?? ""
  );

  const [department, setDepartment] = useState("HR");
  const [priority, setPriority] = useState("Medium");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState(null);

  const [replyBody, setReplyBody] = useState("");

  const filteredTickets = data.tickets.filter(
    (t) => deptFilter === "All" || t.department === deptFilter
  );

  const selectedTicket =
    data.tickets.find((t) => t.id === selectedTicketId) ?? filteredTickets[0];

  async function handleCreateTicket(event) {
    event.preventDefault();
    setError(null);
    if (subject.trim().length < 4 || description.trim().length < 6) {
      setError("Enter a clear subject and description.");
      return;
    }

    try {
      const res = await apiFetch("/api/tickets", {
        method: "POST",
        body: JSON.stringify({
          department,
          priority,
          subject: subject.trim(),
          description: description.trim(),
        }),
      });
      setSelectedTicketId(res.ticket?.id ?? "");
      setSubject("");
      setDescription("");
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to raise ticket.");
    }
  }

  async function handleStatusChange(ticketId, nextStatus) {
    await apiFetch("/api/tickets", {
      method: "PATCH",
      body: JSON.stringify({ action: "status", ticketId, status: nextStatus }),
    });
    await onRefresh();
  }

  async function handleAddReply(event) {
    event.preventDefault();
    if (!selectedTicket || !replyBody.trim()) return;
    await apiFetch("/api/tickets", {
      method: "PATCH",
      body: JSON.stringify({
        action: "comment",
        ticketId: selectedTicket.id,
        body: replyBody.trim(),
      }),
    });
    setReplyBody("");
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionCard
            title="Raise Support Ticket"
            subtitle="HR, IT & Finance service desk with SLA tracking"
          >
            <form onSubmit={handleCreateTicket} className="space-y-3.5">
              {error && (
                <Message
                  severity="error"
                  text={error}
                  className="w-full justify-start"
                />
              )}

              <div className="grid grid-cols-2 gap-3">
                <FormField id="tkt-dept" label="Service Queue" required>
                  <Dropdown
                    inputId="tkt-dept"
                    value={department}
                    options={DEPARTMENT_OPTIONS}
                    onChange={(e) => setDepartment(e.value)}
                    className="w-full"
                  />
                </FormField>

                <FormField id="tkt-priority" label="Priority" required>
                  <Dropdown
                    inputId="tkt-priority"
                    value={priority}
                    options={PRIORITY_OPTIONS}
                    onChange={(e) => setPriority(e.value)}
                    className="w-full"
                  />
                </FormField>
              </div>

              <FormField id="tkt-subject" label="Subject" required>
                <InputText
                  id="tkt-subject"
                  placeholder="VPN access, Form 16 query, dependent update..."
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full"
                />
              </FormField>

              <FormField id="tkt-desc" label="Description" required>
                <InputTextarea
                  id="tkt-desc"
                  rows={3}
                  placeholder="Provide details so the service desk can resolve quickly..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full"
                />
              </FormField>

              <Button
                type="submit"
                label={`Submit ${department} Ticket`}
                icon="pi pi-ticket"
                className="w-full"
              />
            </form>
          </SectionCard>
        </div>

        <div className="lg:col-span-7">
          <SectionCard
            title="Ticket Queues & Live Thread"
            subtitle="Filter by HR, IT, or Finance and collaborate with agents"
            action={
              <div className="flex flex-wrap gap-1.5">
                {["All", "HR", "IT", "Finance"].map((dept) => (
                  <Button
                    key={dept}
                    type="button"
                    label={dept}
                    size="small"
                    outlined={deptFilter !== dept}
                    onClick={() => setDeptFilter(dept)}
                  />
                ))}
              </div>
            }
          >
            <div className="space-y-2.5">
              {filteredTickets.map((tkt) => {
                const isSelected = selectedTicket?.id === tkt.id;
                return (
                  <button
                    key={tkt.id}
                    type="button"
                    onClick={() => setSelectedTicketId(tkt.id)}
                    className={`w-full rounded-xl border p-3 text-left text-xs transition ${
                      isSelected
                        ? "border-blue-600 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/20"
                        : "border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-zinc-600 dark:text-zinc-400">
                          {tkt.ticketNumber}
                        </span>
                        <Tag value={tkt.department} severity="info" />
                        <TicketPriorityTag priority={tkt.priority} />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-zinc-400">
                          SLA {tkt.slaHours}h
                        </span>
                        <TicketStatusTag status={tkt.status} />
                      </div>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {tkt.subject}
                    </p>
                  </button>
                );
              })}
            </div>

            {selectedTicket && (
              <div className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-3 dark:border-zinc-800">
                  <div>
                    <p className="font-mono text-xs text-zinc-500">
                      {selectedTicket.ticketNumber} · {selectedTicket.department}
                    </p>
                    <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {selectedTicket.subject}
                    </h4>
                  </div>
                  {isAdmin ? (
                    <div className="flex flex-wrap gap-1.5">
                      {["Open", "In Progress", "Resolved"].map((st) => (
                        <Button
                          key={st}
                          type="button"
                          label={st}
                          size="small"
                          outlined={selectedTicket.status !== st}
                          severity={st === "Resolved" ? "success" : "secondary"}
                          onClick={() => handleStatusChange(selectedTicket.id, st)}
                        />
                      ))}
                    </div>
                  ) : (
                    <TicketStatusTag status={selectedTicket.status} />
                  )}
                </div>

                <p className="mt-3 text-xs text-zinc-600 dark:text-zinc-300">
                  {selectedTicket.description}
                </p>

                {selectedTicket.comments.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {selectedTicket.comments.map((cmt, idx) => (
                      <div
                        key={cmt.id || idx}
                        className="rounded-lg bg-white p-2.5 text-xs dark:bg-zinc-950"
                      >
                        <p className="font-semibold text-zinc-800 dark:text-zinc-200">
                          {cmt.author}
                        </p>
                        <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">
                          {cmt.body}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleAddReply} className="mt-3 flex items-center gap-2">
                  <InputText
                    placeholder="Add a comment or update..."
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    className="min-w-0 flex-1"
                  />
                  <Button type="submit" label="Reply" size="small" className="shrink-0" />
                </form>
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
