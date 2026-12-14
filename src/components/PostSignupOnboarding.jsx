"use client";

import { useState } from "react";
import { Button } from "primereact/button";
import { Calendar } from "primereact/calendar";
import { InputText } from "primereact/inputtext";
import { InputTextarea } from "primereact/inputtextarea";
import { Tag } from "primereact/tag";
import { ActiveStatusBadge } from "@/components/ActiveStatusBadge";
import { DependencyListEditor } from "@/components/DependencyListEditor";
import { FormField } from "@/components/FormField";
import { PhoneInputWithCountryCode } from "@/components/PhoneInputWithCountryCode";
import {
  createEmptyDependency,
  EMPTY_BANK_DETAILS,
  isValidPhoneDigits,
  MIN_ONBOARDING_DEPENDENCIES,
  normalizePhoneKey,
} from "@/lib/constants";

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

export function PostSignupOnboarding({
  fullName,
  email,
  emailVerified,
  accountStatus,
  checkEmployeeIdTaken,
  onSkipToDashboard,
  onSaveAndProceed,
}) {
  const [employeeId, setEmployeeId] = useState("");
  const [editedFullName, setEditedFullName] = useState(fullName || "");
  const [phoneCountryCode, setPhoneCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [address, setAddress] = useState("");
  const [emergencyCountryCode, setEmergencyCountryCode] = useState("+91");
  const [emergencyNumber, setEmergencyNumber] = useState("");
  const [dependencies, setDependencies] = useState(() => [
    createEmptyDependency(0),
    createEmptyDependency(1),
  ]);
  const [bankDetails, setBankDetails] = useState({
    ...EMPTY_BANK_DETAILS,
  });
  const [errors, setErrors] = useState({
    dependencyItems: {},
  });

  function updateBankField(field, value) {
    setBankDetails((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  function validateForm() {
    const nextErrors = {
      dependencyItems: {},
    };

    const trimmedEmpId = employeeId.trim();
    if (trimmedEmpId && checkEmployeeIdTaken(trimmedEmpId)) {
      nextErrors.employeeId = "This Employee ID is already assigned.";
    }

    if (editedFullName.trim().length < 2) {
      nextErrors.fullName = "Full name is required.";
    }

    if (!isValidPhoneDigits(phone)) {
      nextErrors.phone = "Enter a valid phone number (7–15 digits).";
    }

    if (!dob) {
      nextErrors.dob = "Date of birth is required.";
    } else if (dob > formatLocalDate(new Date())) {
      nextErrors.dob = "Date of birth cannot be in the future.";
    }

    if (address.trim().length < 5) {
      nextErrors.address = "Enter your full residential address.";
    }

    if (!isValidPhoneDigits(emergencyNumber)) {
      nextErrors.emergencyContactNumber =
        "Enter a valid emergency contact number (7–15 digits).";
    }

    if (dependencies.length < MIN_ONBOARDING_DEPENDENCIES) {
      nextErrors.dependenciesSection = `Please fill at least ${MIN_ONBOARDING_DEPENDENCIES} dependencies to proceed.`;
    }

    const emergencyKey = normalizePhoneKey(emergencyCountryCode, emergencyNumber);
    const seenPhones = new Set();

    for (const dep of dependencies) {
      const itemErr = {};

      if (dep.name.trim().length < 2) {
        itemErr.name = "Name is required.";
      }

      if (dep.relationship === "Other" && !dep.customRelationship?.trim()) {
        itemErr.relationship = "Specify the relationship.";
      }

      if (dep.age.trim()) {
        const numericAge = Number(dep.age.trim());
        if (
          !Number.isInteger(numericAge) ||
          numericAge < 0 ||
          numericAge > 120
        ) {
          itemErr.age = "Enter a valid age (0–120).";
        }
      }

      if (!isValidPhoneDigits(dep.contactNumber)) {
        itemErr.contactNumber = "Enter a valid contact number (7–15 digits).";
      } else {
        const depKey = normalizePhoneKey(
          dep.contactCountryCode,
          dep.contactNumber
        );
        if (emergencyKey && depKey === emergencyKey) {
          itemErr.contactNumber =
            "Cannot match the emergency contact number.";
        } else if (seenPhones.has(depKey)) {
          itemErr.contactNumber =
            "Duplicate number — use a different contact number.";
        } else {
          seenPhones.add(depKey);
        }
      }

      if (Object.keys(itemErr).length > 0) {
        nextErrors.dependencyItems[dep.id] = itemErr;
      }
    }

    if (bankDetails.bankName.trim().length < 2) {
      nextErrors.bankName = "Bank name is required.";
    }

    if (bankDetails.accountHolderName.trim().length < 2) {
      nextErrors.accountHolderName = "Account holder name is required.";
    }

    const cleanAcct = bankDetails.accountNumber.replace(/\s+/g, "");
    if (!/^[a-zA-Z0-9]{6,22}$/.test(cleanAcct)) {
      nextErrors.accountNumber =
        "Enter a valid account number (6–22 alphanumeric characters).";
    }

    const cleanIfsc = bankDetails.ifscOrRoutingCode.trim();
    if (!/^[a-zA-Z0-9]{4,15}$/.test(cleanIfsc)) {
      nextErrors.ifscOrRoutingCode =
        "Enter a valid IFSC / Routing code (4–15 characters).";
    }

    setErrors(nextErrors);

    const hasTopErrors = Boolean(
      nextErrors.employeeId ||
        nextErrors.fullName ||
        nextErrors.phone ||
        nextErrors.dob ||
        nextErrors.address ||
        nextErrors.emergencyContactNumber ||
        nextErrors.dependenciesSection ||
        nextErrors.bankName ||
        nextErrors.accountHolderName ||
        nextErrors.accountNumber ||
        nextErrors.ifscOrRoutingCode
    );

    return !hasTopErrors && Object.keys(nextErrors.dependencyItems).length === 0;
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!validateForm()) {
      return;
    }

    onSaveAndProceed({
      employeeId: employeeId.trim(),
      fullName: editedFullName.trim(),
      phoneCountryCode,
      phone: phone.trim(),
      dob,
      address: address.trim(),
      emergencyContactCountryCode: emergencyCountryCode,
      emergencyContactNumber: emergencyNumber.trim(),
      dependencies: dependencies.map((dep) => ({
        ...dep,
        name: dep.name.trim(),
        customRelationship: dep.customRelationship?.trim() ?? "",
        age: dep.age.trim(),
        contactNumber: dep.contactNumber.trim(),
      })),
      bankDetails: {
        bankName: bankDetails.bankName.trim(),
        accountHolderName: bankDetails.accountHolderName.trim(),
        accountNumber: bankDetails.accountNumber.replace(/\s+/g, ""),
        ifscOrRoutingCode: bankDetails.ifscOrRoutingCode.trim().toUpperCase(),
      },
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Welcome, {fullName}
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Complete your employee details below or jump straight to your dashboard.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {accountStatus === "ACTIVE" && (
              <ActiveStatusBadge label="Account Active" />
            )}
            {emailVerified && (
              <Tag value="Email Verified" icon="pi pi-verified" severity="info" rounded />
            )}
          </div>
        </div>
      </div>

      {/* Section 1: Personal & Contact Details */}
      <fieldset className="space-y-4">
        <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          1. Employee &amp; Personal Details
        </legend>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="onboarding-email"
                className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                Work Email
              </label>
              {emailVerified && (
                <Tag value="Verified" icon="pi pi-check" severity="success" rounded />
              )}
            </div>
            <InputText
              id="onboarding-email"
              type="email"
              readOnly
              value={email}
              className="w-full"
            />
          </div>

          <FormField
            id="onboarding-fullname"
            label="Full Name"
            required
            error={errors.fullName}
          >
            <InputText
              id="onboarding-fullname"
              type="text"
              placeholder="Priya Nair"
              value={editedFullName}
              onChange={(e) => {
                setEditedFullName(e.target.value);
                if (errors.fullName) {
                  setErrors((prev) => ({ ...prev, fullName: undefined }));
                }
              }}
              invalid={Boolean(errors.fullName)}
              className="w-full"
            />
          </FormField>

          <FormField
            id="onboarding-empid"
            label="Employee ID"
            error={errors.employeeId}
            hint="Optional — manual entry"
          >
            <InputText
              id="onboarding-empid"
              type="text"
              placeholder="EMP-001"
              value={employeeId}
              onChange={(e) => {
                setEmployeeId(e.target.value);
                if (errors.employeeId) {
                  setErrors((prev) => ({ ...prev, employeeId: undefined }));
                }
              }}
              invalid={Boolean(errors.employeeId)}
              className="w-full"
            />
          </FormField>

          <FormField id="onboarding-dob" label="Date of Birth" required error={errors.dob}>
            <Calendar
              inputId="onboarding-dob"
              value={parseLocalDate(dob)}
              onChange={(e) => {
                setDob(formatLocalDate(e.value));
                if (errors.dob) {
                  setErrors((prev) => ({ ...prev, dob: undefined }));
                }
              }}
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
              id="onboarding-phone"
              label="Phone Number"
              required
              error={errors.phone}
            >
              <PhoneInputWithCountryCode
                id="onboarding-phone"
                countryCode={phoneCountryCode}
                number={phone}
                onCountryCodeChange={setPhoneCountryCode}
                onNumberChange={(num) => {
                  setPhone(num);
                  if (errors.phone) {
                    setErrors((prev) => ({ ...prev, phone: undefined }));
                  }
                }}
                hasError={Boolean(errors.phone)}
                describedBy={errors.phone ? "onboarding-phone-error" : undefined}
              />
            </FormField>
          </div>

          <div className="sm:col-span-2">
            <FormField
              id="onboarding-emergency"
              label="Emergency Contact Number"
              required
              error={errors.emergencyContactNumber}
            >
              <PhoneInputWithCountryCode
                id="onboarding-emergency"
                countryCode={emergencyCountryCode}
                number={emergencyNumber}
                onCountryCodeChange={setEmergencyCountryCode}
                onNumberChange={(num) => {
                  setEmergencyNumber(num);
                  if (errors.emergencyContactNumber) {
                    setErrors((prev) => ({
                      ...prev,
                      emergencyContactNumber: undefined,
                    }));
                  }
                }}
                hasError={Boolean(errors.emergencyContactNumber)}
                describedBy={
                  errors.emergencyContactNumber
                    ? "onboarding-emergency-error"
                    : undefined
                }
              />
            </FormField>
          </div>

          <div className="sm:col-span-2">
            <FormField
              id="onboarding-address"
              label="Residential Address"
              required
              error={errors.address}
            >
              <InputTextarea
                id="onboarding-address"
                rows={2}
                placeholder="Street, City, State, Postal Code"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  if (errors.address) {
                    setErrors((prev) => ({ ...prev, address: undefined }));
                  }
                }}
                invalid={Boolean(errors.address)}
                className="w-full"
              />
            </FormField>
          </div>
        </div>
      </fieldset>

      {/* Section 2: Dependencies */}
      <fieldset className="border-t border-zinc-200 pt-5 dark:border-zinc-800">
        <legend className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          2. Dependencies
        </legend>

        <DependencyListEditor
          dependencies={dependencies}
          onChange={(nextDeps) => {
            setDependencies(nextDeps);
            if (
              errors.dependenciesSection ||
              Object.keys(errors.dependencyItems).length > 0
            ) {
              setErrors((prev) => ({
                ...prev,
                dependenciesSection: undefined,
                dependencyItems: {},
              }));
            }
          }}
          errors={errors.dependencyItems}
          sectionError={errors.dependenciesSection}
          minCount={MIN_ONBOARDING_DEPENDENCIES}
        />
      </fieldset>

      {/* Section 3: Bank Details */}
      <fieldset className="space-y-4 border-t border-zinc-200 pt-5 dark:border-zinc-800">
        <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          3. Bank Details
        </legend>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            id="bank-name"
            label="Bank Name"
            required
            error={errors.bankName}
          >
            <InputText
              id="bank-name"
              type="text"
              placeholder="HDFC Bank / Chase"
              value={bankDetails.bankName}
              onChange={(e) => updateBankField("bankName", e.target.value)}
              invalid={Boolean(errors.bankName)}
              className="w-full"
            />
          </FormField>

          <FormField
            id="bank-holder-name"
            label="Account Holder Name"
            required
            error={errors.accountHolderName}
          >
            <InputText
              id="bank-holder-name"
              type="text"
              placeholder="Name on bank account"
              value={bankDetails.accountHolderName}
              onChange={(e) =>
                updateBankField("accountHolderName", e.target.value)
              }
              invalid={Boolean(errors.accountHolderName)}
              className="w-full"
            />
          </FormField>

          <FormField
            id="bank-account-number"
            label="Account Number"
            required
            error={errors.accountNumber}
          >
            <InputText
              id="bank-account-number"
              type="text"
              inputMode="numeric"
              placeholder="Account number"
              value={bankDetails.accountNumber}
              onChange={(e) => updateBankField("accountNumber", e.target.value)}
              invalid={Boolean(errors.accountNumber)}
              className="w-full"
            />
          </FormField>

          <FormField
            id="bank-ifsc-routing"
            label="IFSC / Routing Code"
            required
            error={errors.ifscOrRoutingCode}
          >
            <InputText
              id="bank-ifsc-routing"
              type="text"
              placeholder="HDFC0001234"
              value={bankDetails.ifscOrRoutingCode}
              onChange={(e) =>
                updateBankField("ifscOrRoutingCode", e.target.value.toUpperCase())
              }
              invalid={Boolean(errors.ifscOrRoutingCode)}
              className="w-full font-mono uppercase"
            />
          </FormField>
        </div>
      </fieldset>

      <div className="flex flex-col gap-2.5 border-t border-zinc-200 pt-5 sm:flex-row dark:border-zinc-800">
        <Button
          type="button"
          label="Skip for Now → Go to Dashboard"
          severity="secondary"
          outlined
          className="w-full"
          onClick={onSkipToDashboard}
        />
        <Button
          type="submit"
          label="Save Details & Proceed"
          icon="pi pi-check"
          className="w-full"
        />
      </div>
    </form>
  );
}
