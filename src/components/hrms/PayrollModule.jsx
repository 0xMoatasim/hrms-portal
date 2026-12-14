"use client";

import { useState } from "react";
import { Button } from "primereact/button";
import { Column } from "primereact/column";
import { DataTable } from "primereact/datatable";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { Message } from "primereact/message";
import { Tag } from "primereact/tag";
import { formatInr, SectionCard } from "@/components/hrms/PrimeUiHelpers";
import { apiFetch } from "@/lib/apiClient";

export function PayrollModule({ data, users = [], isAdmin = false, onRefresh }) {
  const [selectedPayslipId, setSelectedPayslipId] = useState(
    data.payslips[0]?.id ?? ""
  );
  const [salaryUserId, setSalaryUserId] = useState(users[0]?.id ?? "");
  const [newSalary, setNewSalary] = useState("1200000");
  const [feedback, setFeedback] = useState(null);

  const selectedPayslip =
    data.payslips.find((p) => p.id === selectedPayslipId) ?? data.payslips[0];

  const payslipOptions = data.payslips.map((p) => ({
    label: isAdmin ? `${p.employeeName} · ${p.month}` : p.month,
    value: p.id,
  }));

  const userOptions = users.map((u) => ({
    label: `${u.fullName} (${u.email})`,
    value: u.id,
  }));

  async function toggleTaxRegime() {
    await apiFetch("/api/payroll", {
      method: "PATCH",
      body: JSON.stringify({ action: "toggleRegime" }),
    });
    await onRefresh();
  }

  async function handleMarkPaid() {
    if (!selectedPayslip) return;
    await apiFetch("/api/payroll", {
      method: "PATCH",
      body: JSON.stringify({ action: "markPaid", payslipId: selectedPayslip.id }),
    });
    await onRefresh();
  }

  async function handleUpdateSalary(event) {
    event.preventDefault();
    setFeedback(null);
    if (!salaryUserId || !newSalary) return;
    await apiFetch("/api/payroll", {
      method: "PATCH",
      body: JSON.stringify({
        action: "updateSalary",
        userId: salaryUserId,
        annualSalary: Number(newSalary),
      }),
    });
    setFeedback("Salary structure updated and monthly payslip generated.");
    await onRefresh();
  }

  function downloadStatementCsv() {
    const tc = data.taxComputation;
    const rows = [
      ["Section", "Description", "Declared (₹)", "Eligible Cap (₹)", "Approved (₹)"],
      ...(tc.lines || []).map((line) => [
        line.section,
        line.description,
        String(line.declaredAmount),
        String(line.eligibleCap),
        String(line.approvedAmount),
      ]),
    ]
      .map((r) => r.join(","))
      .join("\r\n");

    const blob = new Blob([rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tax-computation-${tc.fiscalYear.replace(/\s+/g, "-")}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {isAdmin && (
        <SectionCard
          title="Payroll Controls (Admin)"
          subtitle="Update employee annual CTC and generate monthly payslips"
        >
          {feedback && (
            <Message
              severity="success"
              text={feedback}
              className="mb-3 w-full justify-start"
            />
          )}
          <form
            onSubmit={handleUpdateSalary}
            className="grid grid-cols-1 gap-3 sm:grid-cols-12"
          >
            <div className="sm:col-span-5">
              <Dropdown
                value={salaryUserId}
                options={userOptions}
                onChange={(e) => setSalaryUserId(e.value)}
                placeholder="Select employee"
                className="w-full"
              />
            </div>
            <div className="sm:col-span-4">
              <InputText
                type="number"
                min={100000}
                step={50000}
                placeholder="Annual Salary (INR)"
                value={newSalary}
                onChange={(e) => setNewSalary(e.target.value)}
                className="w-full"
              />
            </div>
            <div className="sm:col-span-3">
              <Button
                type="submit"
                label="Update & Issue Payslip"
                icon="pi pi-check"
                className="w-full"
              />
            </div>
          </form>
        </SectionCard>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionCard
            title="Monthly Payslips"
            subtitle="Earnings, statutory deductions & net pay"
            action={
              <Dropdown
                aria-label="Select payslip month"
                value={selectedPayslip?.id ?? ""}
                options={payslipOptions}
                onChange={(e) => setSelectedPayslipId(e.value)}
                className="w-52"
              />
            }
          >
            {selectedPayslip && (
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-xl bg-zinc-50 p-4 dark:bg-zinc-900">
                  <div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Net Disbursed ({selectedPayslip.month})
                    </p>
                    <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                      {formatInr(selectedPayslip.netPay)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Tag
                      value={selectedPayslip.status}
                      severity={selectedPayslip.status === "Paid" ? "success" : "warning"}
                      rounded
                    />
                    {isAdmin && selectedPayslip.status !== "Paid" && (
                      <Button
                        type="button"
                        label="Mark Paid"
                        size="small"
                        severity="success"
                        outlined
                        onClick={handleMarkPaid}
                      />
                    )}
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <p className="font-semibold uppercase text-zinc-500">Earnings</p>
                  {selectedPayslip.earnings.map((item) => (
                    <div key={item.label} className="flex justify-between">
                      <span>{item.label}</span>
                      <span className="font-mono font-medium">
                        {formatInr(item.amount)}
                      </span>
                    </div>
                  ))}
                  <p className="pt-2 font-semibold uppercase text-zinc-500">
                    Deductions &amp; Tax
                  </p>
                  {selectedPayslip.deductionItems.map((item) => (
                    <div
                      key={item.label}
                      className="flex justify-between text-red-600 dark:text-red-400"
                    >
                      <span>{item.label}</span>
                      <span className="font-mono">-{formatInr(item.amount)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-red-600 dark:text-red-400">
                    <span>Income Tax Withheld (TDS)</span>
                    <span className="font-mono">
                      -{formatInr(selectedPayslip.taxWithheld)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </SectionCard>
        </div>

        <div className="lg:col-span-7">
          <SectionCard
            title={`Tax Computation Sheet (${data.taxComputation.fiscalYear})`}
            subtitle={`Current selection: ${data.taxComputation.regime}`}
            action={
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  label={`Switch to ${
                    data.taxComputation.regime === "New Regime"
                      ? "Old Regime"
                      : "New Regime"
                  }`}
                  size="small"
                  outlined
                  onClick={toggleTaxRegime}
                />
                <Button
                  type="button"
                  label="Export CSV"
                  icon="pi pi-download"
                  size="small"
                  severity="secondary"
                  onClick={downloadStatementCsv}
                />
              </div>
            }
          >
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
                <p className="text-[11px] text-zinc-500">Annual Gross</p>
                <p className="text-sm font-bold">
                  {formatInr(data.taxComputation.annualGross)}
                </p>
              </div>
              <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
                <p className="text-[11px] text-zinc-500">Taxable Income</p>
                <p className="text-sm font-bold">
                  {formatInr(data.taxComputation.taxableIncome)}
                </p>
              </div>
              <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
                <p className="text-[11px] text-zinc-500">Est. Annual Tax</p>
                <p className="text-sm font-bold text-amber-600">
                  {formatInr(data.taxComputation.estimatedAnnualTax)}
                </p>
              </div>
              <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
                <p className="text-[11px] text-zinc-500">Remaining Tax</p>
                <p className="text-sm font-bold text-blue-600">
                  {formatInr(data.taxComputation.remainingTax)}
                </p>
              </div>
            </div>

            <DataTable
              value={data.taxComputation.lines || []}
              dataKey="section"
              responsiveLayout="scroll"
              size="small"
            >
              <Column field="section" header="Section" />
              <Column field="description" header="Description" />
              <Column
                header="Declared"
                body={(line) => (
                  <span className="font-mono">{formatInr(line.declaredAmount)}</span>
                )}
              />
              <Column
                header="Cap"
                body={(line) => (
                  <span className="font-mono">{formatInr(line.eligibleCap)}</span>
                )}
              />
              <Column
                header="Approved"
                body={(line) => (
                  <span className="font-mono font-semibold text-emerald-600">
                    {formatInr(line.approvedAmount)}
                  </span>
                )}
              />
            </DataTable>
          </SectionCard>
        </div>
      </div>

      <SectionCard
        title="Annual Salary & Tax Statements"
        subtitle="Official year-end earnings and tax deduction summary"
      >
        <div className="grid grid-cols-1 gap-4">
          {data.annualStatements.map((stmt) => (
            <div
              key={stmt.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {stmt.fiscalYear} Annual Statement
                  </h4>
                  <Tag value={stmt.formCode} severity="info" className="font-mono" />
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Earnings: {formatInr(stmt.totalEarnings)} · Bonus:{" "}
                  {formatInr(stmt.totalBonus)} · Exemptions:{" "}
                  {formatInr(stmt.totalExemptions)} · Tax Deducted:{" "}
                  {formatInr(stmt.totalTaxDeducted)} · Employer PF:{" "}
                  {formatInr(stmt.employerPfContribution)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-[11px] text-zinc-500">Net Paid</p>
                  <p className="text-base font-bold text-emerald-600">
                    {formatInr(stmt.netDisbursed)}
                  </p>
                </div>
                <Button
                  type="button"
                  label="Print"
                  icon="pi pi-print"
                  size="small"
                  outlined
                  onClick={() => window.print()}
                />
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
