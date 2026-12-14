"use client";

import { InputOtp } from "primereact/inputotp";

const OTP_LENGTH = 6;

export function OtpInput({
  value,
  onChange,
  hasError = false,
  disabled = false,
}) {
  return (
    <div className="flex justify-center">
      <InputOtp
        value={value}
        length={OTP_LENGTH}
        integerOnly
        disabled={disabled}
        invalid={hasError}
        onChange={(e) => onChange(String(e.value ?? ""))}
        aria-label={`Enter ${OTP_LENGTH}-digit verification code`}
      />
    </div>
  );
}
