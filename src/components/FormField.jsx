"use client";

import { InputText } from "primereact/inputtext";
import { InputTextarea } from "primereact/inputtextarea";

/**
 * Shared PrimeReact-aligned class for native time/date inputs when needed.
 */
export const INPUT_BASE_CLASS =
  "p-inputtext p-component w-full";

export const INPUT_ERROR_CLASS = "p-invalid";

export function PrimeInput({ fluid: _fluid, invalid, className = "", ...rest }) {
  return (
    <InputText
      {...rest}
      invalid={Boolean(invalid)}
      className={`w-full ${className}`.trim()}
    />
  );
}

export function PrimeTextarea({ fluid: _fluid, invalid, className = "", ...rest }) {
  return (
    <InputTextarea
      {...rest}
      invalid={Boolean(invalid)}
      className={`w-full ${className}`.trim()}
    />
  );
}

export function FormField({
  id,
  label,
  required = false,
  error,
  hint,
  children,
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
      >
        {label}
        {required && (
          <span className="ml-0.5 text-red-500" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs text-red-600 dark:text-red-400"
        >
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">{hint}</p>
      ) : null}
    </div>
  );
}
