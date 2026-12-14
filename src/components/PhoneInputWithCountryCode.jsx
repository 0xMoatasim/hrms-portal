"use client";

import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { COUNTRY_CODES } from "@/lib/countryCodes";

export function PhoneInputWithCountryCode({
  id,
  countryCode,
  number,
  onCountryCodeChange,
  onNumberChange,
  placeholder = "9876543210",
  hasError = false,
  describedBy,
}) {
  return (
    <div className="flex w-full items-stretch gap-2">
      <Dropdown
        aria-label="Country code"
        value={countryCode}
        options={COUNTRY_CODES}
        optionLabel="label"
        optionValue="code"
        filter
        filterBy="label,code,iso"
        onChange={(e) => onCountryCodeChange(e.value)}
        className="w-36 shrink-0 sm:w-44"
        placeholder="Code"
      />
      <InputText
        id={id}
        type="tel"
        inputMode="tel"
        placeholder={placeholder}
        value={number}
        onChange={(e) => onNumberChange(e.target.value)}
        invalid={hasError}
        aria-invalid={hasError}
        aria-describedby={describedBy}
        className="w-full flex-1"
      />
    </div>
  );
}
