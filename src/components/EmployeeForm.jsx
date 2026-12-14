"use client";

import { Button } from "primereact/button";
import { Calendar } from "primereact/calendar";
import { Card } from "primereact/card";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { InputTextarea } from "primereact/inputtextarea";
import { Tag } from "primereact/tag";
import { DependencyListEditor } from "@/components/DependencyListEditor";
import { FormField } from "@/components/FormField";
import { PhoneInputWithCountryCode } from "@/components/PhoneInputWithCountryCode";
import {
  DEPARTMENTS,
  EMPLOYEE_STATUSES,
  EMPLOYMENT_TYPES,
  WORK_MODES,
} from "@/lib/constants";

const DEPARTMENT_OPTIONS = DEPARTMENTS.map((d) => ({ label: d, value: d }));
const EMPLOYMENT_TYPE_OPTIONS = EMPLOYMENT_TYPES.map((t) => ({ label: t, value: t }));
const WORK_MODE_OPTIONS = WORK_MODES.map((m) => ({ label: m, value: m }));
const STATUS_OPTIONS = EMPLOYEE_STATUSES.map((s) => ({ label: s, value: s }));

function parseLocalDate(isoDate) {
  if (!isoDate) return null;
  const parsed = new Date(`${isoDate}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatLocalDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function EmployeeForm({
  formData,
  errors,
  isEditing,
  onFieldChange,
  onSubmit,
  onReset,
  onCancelEdit,
}) {
  function updateBankField(field, value) {
    onFieldChange("bankDetails", {
      ...formData.bankDetails,
      [field]: value,
    });
  }

  return (
    <Card
      aria-labelledby="employee-form-heading"
      className="border border-zinc-200 shadow-sm dark:border-zinc-800"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-4 dark:border-zinc-800">
        <div>
          <h2
            id="employee-form-heading"
            className="text-lg font-semibold text-zinc-900 dark:text-zinc-100"
          >
            {isEditing ? "Edit Employee Record" : "Add New Employee"}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Fields marked with <span className="text-red-500">*</span> are required.
          </p>
        </div>
        {isEditing && <Tag value="Editing" severity="info" />}
      </div>

      <form onSubmit={onSubmit} noValidate className="space-y-6">
        {/* Identity & Contact */}
        <fieldset className="space-y-4">
          <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Identity &amp; Contact
          </legend>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              id="employeeId"
              label="Employee ID"
              required
              error={errors.employeeId}
            >
              <InputText
                id="employeeId"
                name="employeeId"
                type="text"
                placeholder="EMP-001"
                value={formData.employeeId}
                onChange={(e) => onFieldChange("employeeId", e.target.value)}
                invalid={Boolean(errors.employeeId)}
                className="w-full"
              />
            </FormField>

            <FormField
              id="fullName"
              label="Full Name"
              required
              error={errors.fullName}
            >
              <InputText
                id="fullName"
                name="fullName"
                type="text"
                placeholder="Jane Doe"
                value={formData.fullName}
                onChange={(e) => onFieldChange("fullName", e.target.value)}
                invalid={Boolean(errors.fullName)}
                className="w-full"
              />
            </FormField>

            <FormField
              id="email"
              label="Work Email"
              required
              error={errors.email}
            >
              <InputText
                id="email"
                name="email"
                type="email"
                placeholder="jane.doe@company.com"
                value={formData.email}
                onChange={(e) => onFieldChange("email", e.target.value)}
                invalid={Boolean(errors.email)}
                className="w-full"
              />
            </FormField>

            <FormField
              id="dob"
              label="Date of Birth"
              error={errors.dob}
            >
              <Calendar
                inputId="dob"
                value={parseLocalDate(formData.dob)}
                onChange={(e) => onFieldChange("dob", formatLocalDate(e.value))}
                dateFormat="yy-mm-dd"
                maxDate={new Date()}
                showIcon
                placeholder="YYYY-MM-DD"
                invalid={Boolean(errors.dob)}
                className="w-full"
                inputClassName="w-full"
              />
            </FormField>

            <div className="sm:col-span-2">
              <FormField
                id="phone"
                label="Phone Number"
                required
                error={errors.phone}
              >
                <PhoneInputWithCountryCode
                  id="phone"
                  countryCode={formData.phoneCountryCode}
                  number={formData.phone}
                  onCountryCodeChange={(code) =>
                    onFieldChange("phoneCountryCode", code)
                  }
                  onNumberChange={(num) => onFieldChange("phone", num)}
                  hasError={Boolean(errors.phone)}
                  describedBy={errors.phone ? "phone-error" : undefined}
                />
              </FormField>
            </div>

            <div className="sm:col-span-2">
              <FormField
                id="emergencyContactNumber"
                label="Emergency Contact Number"
                error={errors.emergencyContactNumber}
                hint="Optional"
              >
                <PhoneInputWithCountryCode
                  id="emergencyContactNumber"
                  countryCode={formData.emergencyContactCountryCode}
                  number={formData.emergencyContactNumber}
                  onCountryCodeChange={(code) =>
                    onFieldChange("emergencyContactCountryCode", code)
                  }
                  onNumberChange={(num) =>
                    onFieldChange("emergencyContactNumber", num)
                  }
                  hasError={Boolean(errors.emergencyContactNumber)}
                  describedBy={
                    errors.emergencyContactNumber
                      ? "emergencyContactNumber-error"
                      : undefined
                  }
                />
              </FormField>
            </div>

            <div className="sm:col-span-2">
              <FormField
                id="address"
                label="Residential Address"
                error={errors.address}
              >
                <InputTextarea
                  id="address"
                  name="address"
                  rows={2}
                  placeholder="Street, City, State, Postal Code"
                  value={formData.address}
                  onChange={(e) => onFieldChange("address", e.target.value)}
                  className="w-full"
                />
              </FormField>
            </div>
          </div>
        </fieldset>

        {/* Role & Placement */}
        <fieldset className="space-y-4 border-t border-zinc-200 pt-5 dark:border-zinc-800">
          <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Role &amp; Placement
          </legend>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="department" label="Department" required>
              <Dropdown
                inputId="department"
                value={formData.department}
                options={DEPARTMENT_OPTIONS}
                onChange={(e) => onFieldChange("department", e.value)}
                className="w-full"
              />
            </FormField>

            <FormField
              id="jobTitle"
              label="Job Title"
              required
              error={errors.jobTitle}
            >
              <InputText
                id="jobTitle"
                name="jobTitle"
                type="text"
                placeholder="Software Engineer"
                value={formData.jobTitle}
                onChange={(e) => onFieldChange("jobTitle", e.target.value)}
                invalid={Boolean(errors.jobTitle)}
                className="w-full"
              />
            </FormField>

            <FormField id="employmentType" label="Employment Type" required>
              <Dropdown
                inputId="employmentType"
                value={formData.employmentType}
                options={EMPLOYMENT_TYPE_OPTIONS}
                onChange={(e) => onFieldChange("employmentType", e.value)}
                className="w-full"
              />
            </FormField>

            <FormField id="workMode" label="Work Mode" required>
              <Dropdown
                inputId="workMode"
                value={formData.workMode}
                options={WORK_MODE_OPTIONS}
                onChange={(e) => onFieldChange("workMode", e.value)}
                className="w-full"
              />
            </FormField>
          </div>
        </fieldset>

        {/* Compensation & Dates */}
        <fieldset className="space-y-4 border-t border-zinc-200 pt-5 dark:border-zinc-800">
          <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Compensation &amp; Dates
          </legend>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField
              id="startDate"
              label="Start Date"
              required
              error={errors.startDate}
            >
              <Calendar
                inputId="startDate"
                value={parseLocalDate(formData.startDate)}
                onChange={(e) =>
                  onFieldChange("startDate", formatLocalDate(e.value))
                }
                dateFormat="yy-mm-dd"
                showIcon
                placeholder="YYYY-MM-DD"
                invalid={Boolean(errors.startDate)}
                className="w-full"
                inputClassName="w-full"
              />
            </FormField>

            <FormField
              id="salary"
              label="Annual Salary (USD)"
              error={errors.salary}
              hint="Optional"
            >
              <InputText
                id="salary"
                name="salary"
                type="number"
                min={0}
                step={500}
                placeholder="85000"
                value={formData.salary}
                onChange={(e) => onFieldChange("salary", e.target.value)}
                invalid={Boolean(errors.salary)}
                className="w-full"
              />
            </FormField>

            <FormField id="status" label="Employment Status" required>
              <Dropdown
                inputId="status"
                value={formData.status}
                options={STATUS_OPTIONS}
                onChange={(e) => onFieldChange("status", e.value)}
                className="w-full"
              />
            </FormField>
          </div>
        </fieldset>

        {/* Dependencies */}
        <fieldset className="border-t border-zinc-200 pt-5 dark:border-zinc-800">
          <legend className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Dependencies
          </legend>

          <DependencyListEditor
            dependencies={formData.dependencies}
            onChange={(nextDeps) => onFieldChange("dependencies", nextDeps)}
            errors={errors.dependencyItems}
            minCount={0}
          />
        </fieldset>

        {/* Bank Details */}
        <fieldset className="space-y-4 border-t border-zinc-200 pt-5 dark:border-zinc-800">
          <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Bank Details
          </legend>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              id="emp-bank-name"
              label="Bank Name"
              error={errors.bankName}
            >
              <InputText
                id="emp-bank-name"
                type="text"
                placeholder="HDFC Bank / Chase"
                value={formData.bankDetails.bankName}
                onChange={(e) => updateBankField("bankName", e.target.value)}
                invalid={Boolean(errors.bankName)}
                className="w-full"
              />
            </FormField>

            <FormField
              id="emp-bank-holder"
              label="Account Holder Name"
              error={errors.accountHolderName}
            >
              <InputText
                id="emp-bank-holder"
                type="text"
                placeholder="Account holder name"
                value={formData.bankDetails.accountHolderName}
                onChange={(e) =>
                  updateBankField("accountHolderName", e.target.value)
                }
                invalid={Boolean(errors.accountHolderName)}
                className="w-full"
              />
            </FormField>

            <FormField
              id="emp-bank-acct"
              label="Account Number"
              error={errors.accountNumber}
            >
              <InputText
                id="emp-bank-acct"
                type="text"
                inputMode="numeric"
                placeholder="Account number"
                value={formData.bankDetails.accountNumber}
                onChange={(e) =>
                  updateBankField("accountNumber", e.target.value)
                }
                invalid={Boolean(errors.accountNumber)}
                className="w-full"
              />
            </FormField>

            <FormField
              id="emp-bank-ifsc"
              label="IFSC / Routing Code"
              error={errors.ifscOrRoutingCode}
            >
              <InputText
                id="emp-bank-ifsc"
                type="text"
                placeholder="HDFC0001234"
                value={formData.bankDetails.ifscOrRoutingCode}
                onChange={(e) =>
                  updateBankField(
                    "ifscOrRoutingCode",
                    e.target.value.toUpperCase()
                  )
                }
                invalid={Boolean(errors.ifscOrRoutingCode)}
                className="w-full font-mono uppercase"
              />
            </FormField>
          </div>
        </fieldset>

        {/* Notes */}
        <fieldset className="border-t border-zinc-200 pt-5 dark:border-zinc-800">
          <FormField id="notes" label="Notes" hint="Optional onboarding or role notes">
            <InputTextarea
              id="notes"
              name="notes"
              rows={2}
              placeholder="Team location, reporting manager, equipment notes..."
              value={formData.notes}
              onChange={(e) => onFieldChange("notes", e.target.value)}
              className="w-full"
            />
          </FormField>
        </fieldset>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button
            type="submit"
            label={isEditing ? "Update Employee" : "Save Employee"}
            icon="pi pi-check"
          />

          {isEditing ? (
            <Button
              type="button"
              label="Cancel Edit"
              severity="secondary"
              outlined
              onClick={onCancelEdit}
            />
          ) : (
            <Button
              type="button"
              label="Reset"
              severity="secondary"
              outlined
              onClick={onReset}
            />
          )}
        </div>
      </form>
    </Card>
  );
}
