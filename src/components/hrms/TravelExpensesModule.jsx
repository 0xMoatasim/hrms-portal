"use client";

import { useState } from "react";
import { Button } from "primereact/button";
import { Calendar } from "primereact/calendar";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { Message } from "primereact/message";
import { Tag } from "primereact/tag";
import { FormField } from "@/components/FormField";
import { useLocationTime } from "@/components/hrms/LocationTimeBar";
import {
  ApprovalStatusTag,
  formatLocalDate,
  formatUsd,
  parseLocalDate,
  SectionCard,
} from "@/components/hrms/PrimeUiHelpers";
import { apiFetch } from "@/lib/apiClient";
import { evaluateExpensePolicy } from "@/lib/hrmsStore";
import { offsetIsoDate } from "@/lib/locationTime";

const TRANSPORT_OPTIONS = [
  { label: "Flight", value: "Flight" },
  { label: "Train", value: "Train" },
  { label: "Cab / Rental", value: "Cab / Rental" },
  { label: "Hotel Only", value: "Hotel Only" },
];

const EXPENSE_CATEGORY_OPTIONS = [
  { label: "Meals", value: "Meals" },
  { label: "Travel", value: "Travel" },
  { label: "Lodging", value: "Lodging" },
  { label: "Internet & WFH", value: "Internet & WFH" },
  { label: "Client Hosting", value: "Client Hosting" },
];

export function TravelExpensesModule({ data, isAdmin = false, onRefresh }) {
  const { todayIso } = useLocationTime();

  const [purpose, setPurpose] = useState("");
  const [destination, setDestination] = useState("");
  const [customDepartureDate, setCustomDepartureDate] = useState(null);
  const [customReturnDate, setCustomReturnDate] = useState(null);
  const [transportMode, setTransportMode] = useState("Flight");
  const [estimatedCost, setEstimatedCost] = useState("450");
  const [travelError, setTravelError] = useState(null);

  const [claimTitle, setClaimTitle] = useState("");
  const [category, setCategory] = useState("Meals");
  const [amount, setAmount] = useState("48");
  const [customExpenseDate, setCustomExpenseDate] = useState(null);
  const [merchant, setMerchant] = useState("");
  const [receiptName, setReceiptName] = useState(null);
  const [receiptDataUrl, setReceiptDataUrl] = useState(null);
  const [claimError, setClaimError] = useState(null);

  const departureDate =
    customDepartureDate ?? (todayIso ? offsetIsoDate(todayIso, 3) : "");
  const returnDate =
    customReturnDate ?? (todayIso ? offsetIsoDate(todayIso, 5) : "");
  const expenseDate = customExpenseDate ?? todayIso;

  const numericAmount = Number(amount) || 0;
  const livePolicy = evaluateExpensePolicy(
    category,
    numericAmount,
    Boolean(receiptName)
  );

  function handleReceiptChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setReceiptName(file.name);
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setReceiptDataUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setReceiptDataUrl(null);
    }
  }

  async function handleSubmitTravel(event) {
    event.preventDefault();
    setTravelError(null);
    if (!purpose.trim() || !destination.trim()) {
      setTravelError("Enter travel purpose and destination.");
      return;
    }

    try {
      await apiFetch("/api/travel", {
        method: "POST",
        body: JSON.stringify({
          purpose: purpose.trim(),
          destination: destination.trim(),
          departureDate,
          returnDate,
          transportMode,
          estimatedCost: Number(estimatedCost) || 0,
        }),
      });
      setPurpose("");
      setDestination("");
      await onRefresh();
    } catch (err) {
      setTravelError(err instanceof Error ? err.message : "Failed to submit travel.");
    }
  }

  async function handleSubmitClaim(event) {
    event.preventDefault();
    setClaimError(null);
    if (!claimTitle.trim() || !merchant.trim() || numericAmount <= 0) {
      setClaimError("Enter claim title, merchant, and a positive amount.");
      return;
    }

    try {
      await apiFetch("/api/expenses", {
        method: "POST",
        body: JSON.stringify({
          title: claimTitle.trim(),
          category,
          amount: numericAmount,
          expenseDate,
          merchant: merchant.trim(),
          receiptName,
          receiptDataUrl,
        }),
      });
      setClaimTitle("");
      setMerchant("");
      setReceiptName(null);
      setReceiptDataUrl(null);
      await onRefresh();
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : "Failed to submit claim.");
    }
  }

  async function handleTravelDecision(id, status) {
    await apiFetch("/api/travel", {
      method: "PATCH",
      body: JSON.stringify({ id, status }),
    });
    await onRefresh();
  }

  async function handleClaimDecision(id, status) {
    await apiFetch("/api/expenses", {
      method: "PATCH",
      body: JSON.stringify({ id, status }),
    });
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionCard
            title="New Travel Requisition"
            subtitle="Pre-approve trips, transport & budget"
          >
            <form onSubmit={handleSubmitTravel} className="space-y-3.5">
              {travelError && (
                <Message
                  severity="error"
                  text={travelError}
                  className="w-full justify-start"
                />
              )}

              <FormField id="tr-purpose" label="Business Purpose" required>
                <InputText
                  id="tr-purpose"
                  placeholder="Client onboarding workshop"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full"
                />
              </FormField>

              <FormField id="tr-dest" label="Destination" required>
                <InputText
                  id="tr-dest"
                  placeholder="Mumbai, India"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="w-full"
                />
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField id="tr-depart" label="Departure" required>
                  <Calendar
                    inputId="tr-depart"
                    value={parseLocalDate(departureDate)}
                    onChange={(e) =>
                      setCustomDepartureDate(formatLocalDate(e.value))
                    }
                    dateFormat="yy-mm-dd"
                    showIcon
                    className="w-full"
                    inputClassName="w-full"
                  />
                </FormField>
                <FormField id="tr-return" label="Return" required>
                  <Calendar
                    inputId="tr-return"
                    value={parseLocalDate(returnDate)}
                    onChange={(e) =>
                      setCustomReturnDate(formatLocalDate(e.value))
                    }
                    dateFormat="yy-mm-dd"
                    showIcon
                    className="w-full"
                    inputClassName="w-full"
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <FormField id="tr-mode" label="Mode">
                  <Dropdown
                    inputId="tr-mode"
                    value={transportMode}
                    options={TRANSPORT_OPTIONS}
                    onChange={(e) => setTransportMode(e.value)}
                    className="w-full"
                  />
                </FormField>

                <FormField id="tr-cost" label="Est. Cost ($)">
                  <InputText
                    id="tr-cost"
                    type="number"
                    min={0}
                    value={estimatedCost}
                    onChange={(e) => setEstimatedCost(e.target.value)}
                    className="w-full"
                  />
                </FormField>
              </div>

              <Button
                type="submit"
                label="Submit Travel Request"
                icon="pi pi-send"
                className="w-full"
              />
            </form>
          </SectionCard>
        </div>

        <div className="lg:col-span-7">
          <SectionCard
            title="Reimbursement Claim & Policy Check"
            subtitle="Automated category cap verification & receipt attachment"
          >
            <form onSubmit={handleSubmitClaim} className="space-y-4">
              {claimError && (
                <Message
                  severity="error"
                  text={claimError}
                  className="w-full justify-start"
                />
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField id="exp-title" label="Expense Title" required>
                  <InputText
                    id="exp-title"
                    placeholder="Airport cab & team dinner"
                    value={claimTitle}
                    onChange={(e) => setClaimTitle(e.target.value)}
                    className="w-full"
                  />
                </FormField>

                <FormField id="exp-merchant" label="Merchant" required>
                  <InputText
                    id="exp-merchant"
                    placeholder="Uber / Hilton / Blue Tokai"
                    value={merchant}
                    onChange={(e) => setMerchant(e.target.value)}
                    className="w-full"
                  />
                </FormField>

                <FormField id="exp-category" label="Category" required>
                  <Dropdown
                    inputId="exp-category"
                    value={category}
                    options={EXPENSE_CATEGORY_OPTIONS}
                    onChange={(e) => setCategory(e.value)}
                    className="w-full"
                  />
                </FormField>

                <div className="grid grid-cols-2 gap-3">
                  <FormField id="exp-amount" label="Amount ($)" required>
                    <InputText
                      id="exp-amount"
                      type="number"
                      min={1}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full"
                    />
                  </FormField>

                  <FormField id="exp-date" label="Date" required>
                    <Calendar
                      inputId="exp-date"
                      value={parseLocalDate(expenseDate)}
                      onChange={(e) =>
                        setCustomExpenseDate(formatLocalDate(e.value))
                      }
                      dateFormat="yy-mm-dd"
                      showIcon
                      className="w-full"
                      inputClassName="w-full"
                    />
                  </FormField>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-zinc-300 p-3 dark:border-zinc-700">
                <div className="flex items-center gap-3">
                  {receiptDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={receiptDataUrl}
                      alt="Receipt preview"
                      className="h-10 w-10 rounded-lg object-cover"
                    />
                  ) : (
                    <i className="pi pi-file-arrow-up text-lg text-zinc-500" />
                  )}
                  <div className="text-xs">
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">
                      {receiptName ?? "Upload Receipt (JPG, PNG, PDF)"}
                    </p>
                    <p className="text-zinc-500">
                      Required for claims above $25
                    </p>
                  </div>
                </div>
                <label className="cursor-pointer rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800">
                  Choose File
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleReceiptChange}
                    className="hidden"
                  />
                </label>
              </div>

              <div
                className={`rounded-xl border p-3 text-xs ${
                  livePolicy.passed
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
                }`}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span>
                    {livePolicy.passed
                      ? "✓ Policy Check Passed"
                      : "⚠ Policy Warning"}
                  </span>
                  <span>Cap: {formatUsd(livePolicy.limitUsd)}</span>
                </div>
                {livePolicy.warnings.length > 0 && (
                  <ul className="mt-1 list-inside list-disc space-y-0.5">
                    {livePolicy.warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                )}
              </div>

              <Button
                type="submit"
                label="Submit Reimbursement Claim"
                icon="pi pi-check"
                className="w-full"
              />
            </form>
          </SectionCard>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard title={isAdmin ? "Travel Approval Queue" : "Travel Requisitions"}>
          <div className="space-y-2.5">
            {data.travelRequisitions.map((tr) => (
              <div
                key={tr.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 p-3 text-xs dark:border-zinc-800"
              >
                <div>
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {tr.purpose} — {tr.destination}
                  </p>
                  <p className="text-zinc-500">
                    {tr.employeeName ? `${tr.employeeName} · ` : ""}
                    {tr.departureDate} → {tr.returnDate} · {tr.transportMode} ·{" "}
                    {formatUsd(tr.estimatedCost)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <ApprovalStatusTag status={tr.status} />
                  {isAdmin && tr.status === "Pending" && (
                    <>
                      <Button
                        type="button"
                        label="Approve"
                        size="small"
                        severity="success"
                        outlined
                        onClick={() => handleTravelDecision(tr.id, "Approved")}
                      />
                      <Button
                        type="button"
                        label="Reject"
                        size="small"
                        severity="danger"
                        outlined
                        onClick={() => handleTravelDecision(tr.id, "Rejected")}
                      />
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title={isAdmin ? "Expense Approval Queue" : "Submitted Expense Claims"}>
          <div className="space-y-2.5">
            {data.expenseClaims.map((claim) => (
              <div
                key={claim.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 p-3 text-xs dark:border-zinc-800"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {claim.title}
                    </p>
                    <Tag
                      value={claim.policyCheck?.passed ? "In Policy" : "Escalated"}
                      severity={claim.policyCheck?.passed ? "success" : "warning"}
                    />
                  </div>
                  <p className="text-zinc-500">
                    {claim.employeeName ? `${claim.employeeName} · ` : ""}
                    {claim.category} · {claim.merchant} ·{" "}
                    {formatUsd(claim.amount)} ·{" "}
                    {claim.receiptName ? `Receipt: ${claim.receiptName}` : "No receipt"}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <ApprovalStatusTag status={claim.status} />
                  {isAdmin && claim.status === "Pending" && (
                    <>
                      <Button
                        type="button"
                        label="Approve"
                        size="small"
                        severity="success"
                        outlined
                        onClick={() => handleClaimDecision(claim.id, "Approved")}
                      />
                      <Button
                        type="button"
                        label="Reject"
                        size="small"
                        severity="danger"
                        outlined
                        onClick={() => handleClaimDecision(claim.id, "Rejected")}
                      />
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
