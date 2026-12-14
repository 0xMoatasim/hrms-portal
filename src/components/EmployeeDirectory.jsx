"use client";

import { useMemo, useState } from "react";
import { Button } from "primereact/button";
import { Card } from "primereact/card";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { Tag } from "primereact/tag";
import { ActiveStatusBadge } from "@/components/ActiveStatusBadge";
import {
  DEPARTMENTS,
  EMPLOYEE_STATUSES,
  formatPhoneDisplay,
  resolveDependencyRelationship,
} from "@/lib/constants";

const DEPARTMENT_FILTER_OPTIONS = [
  { label: "All Departments", value: "All" },
  ...DEPARTMENTS.map((dept) => ({ label: dept, value: dept })),
];

const STATUS_FILTER_OPTIONS = [
  { label: "All Statuses", value: "All" },
  ...EMPLOYEE_STATUSES.map((status) => ({ label: status, value: status })),
];

function formatDependencySummary(dep) {
  if (typeof dep === "string") {
    return dep;
  }
  const rel = resolveDependencyRelationship(dep);
  const agePart = dep.age ? `, Age ${dep.age}` : "";
  const phonePart = dep.contactNumber
    ? ` (${formatPhoneDisplay(dep.contactCountryCode, dep.contactNumber)})`
    : "";
  return `${dep.name} — ${rel}${agePart}${phonePart}`;
}

function maskAccountNumber(accountNumber) {
  const clean = accountNumber.trim();
  if (clean.length <= 4) {
    return clean;
  }
  return `${"•".repeat(Math.max(clean.length - 4, 4))}${clean.slice(-4)}`;
}

function formatSalary(salary) {
  if (!salary.trim()) {
    return null;
  }
  const numeric = Number(salary);
  if (Number.isNaN(numeric)) {
    return null;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(numeric);
}

export function EmployeeDirectory({
  employees,
  editingId,
  onEdit,
  onDelete,
  onClearAll,
  onExportCsv,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const filteredEmployees = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return employees.filter((emp) => {
      const matchesDept =
        departmentFilter === "All" || emp.department === departmentFilter;
      const matchesStatus =
        statusFilter === "All" || emp.status === statusFilter;
      if (!matchesDept || !matchesStatus) {
        return false;
      }
      if (!query) {
        return true;
      }
      return [emp.fullName, emp.employeeId, emp.email, emp.jobTitle].some(
        (field) => field.toLowerCase().includes(query)
      );
    });
  }, [employees, searchQuery, departmentFilter, statusFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    departmentFilter !== "All" ||
    statusFilter !== "All";

  function resetFilters() {
    setSearchQuery("");
    setDepartmentFilter("All");
    setStatusFilter("All");
  }

  return (
    <Card
      aria-labelledby="employee-directory-heading"
      className="border border-zinc-200 shadow-sm dark:border-zinc-800"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4 dark:border-zinc-800">
        <div>
          <h2
            id="employee-directory-heading"
            className="text-lg font-semibold text-zinc-900 dark:text-zinc-100"
          >
            Stored Employees ({employees.length})
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Employee records managed in this workspace
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            label="Export CSV"
            icon="pi pi-download"
            size="small"
            severity="secondary"
            outlined
            onClick={onExportCsv}
            disabled={employees.length === 0}
          />

          {employees.length > 0 &&
            (confirmClearAll ? (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  label="Confirm Clear"
                  size="small"
                  severity="danger"
                  onClick={() => {
                    onClearAll();
                    setConfirmClearAll(false);
                  }}
                />
                <Button
                  type="button"
                  label="Cancel"
                  size="small"
                  severity="secondary"
                  outlined
                  onClick={() => setConfirmClearAll(false)}
                />
              </div>
            ) : (
              <Button
                type="button"
                label="Clear All"
                size="small"
                severity="danger"
                outlined
                onClick={() => setConfirmClearAll(true)}
              />
            ))}
        </div>
      </div>

      {/* Filters */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <InputText
          type="search"
          aria-label="Search employees"
          placeholder="Search name, ID, email..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full"
        />

        <Dropdown
          aria-label="Filter by department"
          value={departmentFilter}
          options={DEPARTMENT_FILTER_OPTIONS}
          onChange={(e) => setDepartmentFilter(e.value)}
          className="w-full"
        />

        <Dropdown
          aria-label="Filter by status"
          value={statusFilter}
          options={STATUS_FILTER_OPTIONS}
          onChange={(e) => setStatusFilter(e.value)}
          className="w-full"
        />
      </div>

      {filteredEmployees.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 px-6 py-12 text-center dark:border-zinc-800">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {employees.length === 0
              ? "No employees stored yet"
              : "No matching employees found"}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {employees.length === 0
              ? "Fill out the employee details form and click Save Employee."
              : "Try clearing or changing your search and filter criteria."}
          </p>
          {hasActiveFilters && (
            <Button
              type="button"
              label="Clear Filters"
              size="small"
              severity="secondary"
              outlined
              onClick={resetFilters}
              className="mt-4"
            />
          )}
        </div>
      ) : (
        <ul className="space-y-3" aria-label="Employee records">
          {filteredEmployees.map((emp) => {
            const formattedSalary = formatSalary(emp.salary);
            const isBeingEdited = emp.id === editingId;
            const isConfirmingDelete = confirmDeleteId === emp.id;

            return (
              <li
                key={emp.id}
                className={`rounded-xl border p-4 transition ${
                  isBeingEdited
                    ? "border-blue-500 bg-blue-50/40 dark:border-blue-500/70 dark:bg-blue-950/20"
                    : "border-zinc-200 bg-zinc-50/60 dark:border-zinc-800 dark:bg-zinc-900/40"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                        {emp.employeeId || "ID pending"}
                      </span>
                      {emp.status === "Active" ? (
                        <ActiveStatusBadge label="Active" />
                      ) : (
                        <Tag
                          value={emp.status}
                          severity={
                            emp.status === "On Leave" ? "warning" : "secondary"
                          }
                          rounded
                        />
                      )}
                      {isBeingEdited && <Tag value="Editing" severity="info" rounded />}
                    </div>

                    <h3 className="mt-1 truncate text-base font-semibold text-zinc-900 dark:text-zinc-100">
                      {emp.fullName}
                    </h3>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      {emp.jobTitle} · {emp.department}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      label="Edit"
                      size="small"
                      severity="secondary"
                      outlined
                      onClick={() => {
                        setConfirmDeleteId(null);
                        onEdit(emp);
                      }}
                    />

                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          label="Confirm"
                          size="small"
                          severity="danger"
                          onClick={() => {
                            onDelete(emp.id);
                            setConfirmDeleteId(null);
                          }}
                        />
                        <Button
                          type="button"
                          label="Cancel"
                          size="small"
                          severity="secondary"
                          outlined
                          onClick={() => setConfirmDeleteId(null)}
                        />
                      </div>
                    ) : (
                      <Button
                        type="button"
                        label="Delete"
                        size="small"
                        severity="danger"
                        outlined
                        onClick={() => setConfirmDeleteId(emp.id)}
                      />
                    )}
                  </div>
                </div>

                <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1.5 border-t border-zinc-200 pt-3 text-xs text-zinc-600 sm:grid-cols-2 dark:border-zinc-800 dark:text-zinc-400">
                  <div>
                    <dt className="inline font-medium text-zinc-700 dark:text-zinc-300">
                      Email:{" "}
                    </dt>
                    <dd className="inline break-all">{emp.email}</dd>
                  </div>
                  {emp.phone && (
                    <div>
                      <dt className="inline font-medium text-zinc-700 dark:text-zinc-300">
                        Phone:{" "}
                      </dt>
                      <dd className="inline">
                        {formatPhoneDisplay(
                          emp.phoneCountryCode ?? "+91",
                          emp.phone
                        )}
                      </dd>
                    </div>
                  )}
                  {emp.dob && (
                    <div>
                      <dt className="inline font-medium text-zinc-700 dark:text-zinc-300">
                        DOB:{" "}
                      </dt>
                      <dd className="inline">{emp.dob}</dd>
                    </div>
                  )}
                  {emp.emergencyContactNumber && (
                    <div>
                      <dt className="inline font-medium text-zinc-700 dark:text-zinc-300">
                        Emergency:{" "}
                      </dt>
                      <dd className="inline">
                        {formatPhoneDisplay(
                          emp.emergencyContactCountryCode ?? "+91",
                          emp.emergencyContactNumber
                        )}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="inline font-medium text-zinc-700 dark:text-zinc-300">
                      Type:{" "}
                    </dt>
                    <dd className="inline">
                      {emp.employmentType} ({emp.workMode})
                    </dd>
                  </div>
                  <div>
                    <dt className="inline font-medium text-zinc-700 dark:text-zinc-300">
                      Start Date:{" "}
                    </dt>
                    <dd className="inline">{emp.startDate}</dd>
                  </div>
                  {formattedSalary && (
                    <div>
                      <dt className="inline font-medium text-zinc-700 dark:text-zinc-300">
                        Salary:{" "}
                      </dt>
                      <dd className="inline">{formattedSalary} / yr</dd>
                    </div>
                  )}
                  {emp.address && (
                    <div className="sm:col-span-2">
                      <dt className="inline font-medium text-zinc-700 dark:text-zinc-300">
                        Address:{" "}
                      </dt>
                      <dd className="inline">{emp.address}</dd>
                    </div>
                  )}
                  {emp.bankDetails?.bankName && (
                    <div className="sm:col-span-2">
                      <dt className="inline font-medium text-zinc-700 dark:text-zinc-300">
                        Bank:{" "}
                      </dt>
                      <dd className="inline">
                        {emp.bankDetails.bankName} ·{" "}
                        {emp.bankDetails.accountHolderName} ·{" "}
                        <span className="font-mono">
                          {maskAccountNumber(emp.bankDetails.accountNumber)}
                        </span>{" "}
                        ({emp.bankDetails.ifscOrRoutingCode})
                      </dd>
                    </div>
                  )}
                  {emp.dependencies && emp.dependencies.length > 0 && (
                    <div className="sm:col-span-2">
                      <dt className="font-medium text-zinc-700 dark:text-zinc-300">
                        Dependencies ({emp.dependencies.length}):
                      </dt>
                      <dd className="mt-1">
                        <ul className="list-inside list-disc space-y-0.5">
                          {emp.dependencies.map((dep, idx) => (
                            <li
                              key={typeof dep === "string" ? `${dep}-${idx}` : dep.id}
                            >
                              {formatDependencySummary(dep)}
                            </li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                  )}
                </dl>

                {emp.notes && (
                  <p className="mt-2.5 rounded-lg bg-zinc-100 px-3 py-2 text-xs text-zinc-600 dark:bg-zinc-800/70 dark:text-zinc-300">
                    {emp.notes}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
