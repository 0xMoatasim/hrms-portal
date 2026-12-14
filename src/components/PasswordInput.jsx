"use client";

import { Password } from "primereact/password";

export function PasswordInput({
  id,
  name,
  value,
  onChange,
  placeholder = "••••••••",
  autoComplete,
  hasError = false,
  describedBy,
}) {
  return (
    <Password
      inputId={id}
      name={name}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      autoComplete={autoComplete}
      toggleMask
      feedback={false}
      invalid={hasError}
      aria-invalid={hasError}
      aria-describedby={describedBy}
      className="w-full"
      inputClassName="w-full"
    />
  );
}
