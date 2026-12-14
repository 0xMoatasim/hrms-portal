import { formatPhoneDisplay, resolveDependencyRelationship } from "@/lib/constants";
import {
  HRMS_COLLECTIONS,
  readStorageJson,
  subscribeStorageKey,
  writeStorageJson,
} from "@/lib/storage";

const SERVER_SNAPSHOT = [];

/**
 * Returns a referentially stable snapshot of stored employees for useSyncExternalStore.
 */
export function getEmployeesSnapshot() {
  const employees = readStorageJson(HRMS_COLLECTIONS.employees, SERVER_SNAPSHOT);
  return Array.isArray(employees) ? employees : SERVER_SNAPSHOT;
}

export function getEmployeesServerSnapshot() {
  return SERVER_SNAPSHOT;
}

/**
 * Subscribes to local employee updates and cross-tab storage events.
 */
export function subscribeEmployees(onStoreChange) {
  return subscribeStorageKey(HRMS_COLLECTIONS.employees, onStoreChange);
}

/**
 * Persists employee records and notifies subscribers.
 */
export function writeEmployees(employees) {
  writeStorageJson(HRMS_COLLECTIONS.employees, employees);
}

/**
 * Suggests the next sequential Employee ID (e.g. EMP-001) based on existing IDs.
 */
export function generateNextEmployeeId(employees) {
  let maxNumber = 0;
  for (const emp of employees) {
    const match = /^EMP-(\d+)$/i.exec((emp.employeeId ?? "").trim());
    if (match) {
      const value = Number.parseInt(match[1], 10);
      if (value > maxNumber) {
        maxNumber = value;
      }
    }
  }
  const next = String(maxNumber + 1).padStart(3, "0");
  return `EMP-${next}`;
}

function escapeCsvCell(value) {
  const escaped = String(value ?? "").replace(/"/g, '""');
  return /[",\n\r]/.test(escaped) ? `"${escaped}"` : escaped;
}

/**
 * Converts an array of employees into a CSV string for download.
 */
export function employeesToCsv(employees) {
  const headers = [
    "Employee ID",
    "Full Name",
    "Email",
    "Phone",
    "DOB",
    "Address",
    "Emergency Contact",
    "Department",
    "Job Title",
    "Employment Type",
    "Work Mode",
    "Start Date",
    "Annual Salary",
    "Status",
    "Dependencies",
    "Bank Name",
    "Account Holder",
    "Account Number",
    "IFSC / Routing",
    "Notes",
  ];

  const rows = employees.map((emp) => {
    const depText = (emp.dependencies ?? [])
      .map((dep) => {
        if (typeof dep === "string") {
          return dep;
        }
        const rel = resolveDependencyRelationship(dep);
        const agePart = dep.age ? ` (Age ${dep.age})` : "";
        const phone = formatPhoneDisplay(
          dep.contactCountryCode,
          dep.contactNumber
        );
        return `${dep.name} - ${rel}${agePart} - ${phone}`;
      })
      .join("; ");

    return [
      emp.employeeId,
      emp.fullName,
      emp.email,
      formatPhoneDisplay(emp.phoneCountryCode ?? "+91", emp.phone),
      emp.dob ?? "",
      emp.address ?? "",
      formatPhoneDisplay(
        emp.emergencyContactCountryCode ?? "+91",
        emp.emergencyContactNumber ?? ""
      ),
      emp.department,
      emp.jobTitle,
      emp.employmentType,
      emp.workMode,
      emp.startDate,
      emp.salary,
      emp.status,
      depText,
      emp.bankDetails?.bankName ?? "",
      emp.bankDetails?.accountHolderName ?? "",
      emp.bankDetails?.accountNumber ?? "",
      emp.bankDetails?.ifscOrRoutingCode ?? "",
      emp.notes,
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  return [headers.join(","), ...rows].join("\r\n");
}
