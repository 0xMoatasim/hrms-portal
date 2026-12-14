export const DEPARTMENTS = [
  "Engineering",
  "Product",
  "Design",
  "Human Resources",
  "Finance",
  "Marketing",
  "Sales",
  "Operations",
];

export const EMPLOYMENT_TYPES = [
  "Full-time",
  "Part-time",
  "Contract",
  "Intern",
];

export const WORK_MODES = ["On-site", "Hybrid", "Remote"];

export const EMPLOYEE_STATUSES = ["Active", "On Leave", "Inactive"];

export const DEPENDENCY_RELATIONSHIPS = [
  "Spouse",
  "Child",
  "Parent",
  "Sibling",
  "Guardian",
  "Other",
];

export const MIN_ONBOARDING_DEPENDENCIES = 2;

export const EMPTY_BANK_DETAILS = {
  bankName: "",
  accountHolderName: "",
  accountNumber: "",
  ifscOrRoutingCode: "",
};

export const EMPTY_EMPLOYEE_FORM = {
  employeeId: "",
  fullName: "",
  email: "",
  phoneCountryCode: "+91",
  phone: "",
  dob: "",
  address: "",
  emergencyContactCountryCode: "+91",
  emergencyContactNumber: "",
  department: "Engineering",
  jobTitle: "",
  employmentType: "Full-time",
  workMode: "Hybrid",
  startDate: "",
  salary: "",
  status: "Active",
  dependencies: [],
  bankDetails: { ...EMPTY_BANK_DETAILS },
  notes: "",
};

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isOtpPurpose(value) {
  return value === "signup" || value === "reset-password";
}

export function validatePasswordStrength(password) {
  if (password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (!/[a-zA-Z]/.test(password)) {
    return "Password must include at least one letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must include at least one number.";
  }
  return null;
}

export function createEmptyDependency(index) {
  const uid =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `dep_${Date.now().toString(36)}_${index}_${Math.random().toString(36).slice(2, 6)}`;

  return {
    id: uid,
    name: "",
    relationship: "Spouse",
    customRelationship: "",
    age: "",
    contactCountryCode: "+91",
    contactNumber: "",
  };
}

export function normalizePhoneKey(countryCode, number) {
  const digits = String(number || "").replace(/\D/g, "");
  if (!digits) {
    return "";
  }
  const codeDigits = String(countryCode || "").replace(/\D/g, "");
  return `+${codeDigits}${digits}`;
}

export function isValidPhoneDigits(number) {
  const digits = String(number || "").replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

export function formatPhoneDisplay(countryCode, number) {
  const trimmed = String(number || "").trim();
  if (!trimmed) {
    return "";
  }
  return `${countryCode} ${trimmed}`.trim();
}

export function resolveDependencyRelationship(dep) {
  if (dep.relationship === "Other" && dep.customRelationship?.trim()) {
    return dep.customRelationship.trim();
  }
  return dep.relationship;
}

export function validateEmployeeForm(data, existingEmployees, editingId = null) {
  const errors = {};

  const trimmedId = data.employeeId.trim();
  if (!trimmedId) {
    errors.employeeId = "Employee ID is required.";
  } else {
    const duplicateId = existingEmployees.some(
      (emp) =>
        emp.id !== editingId &&
        emp.employeeId.trim().toLowerCase() === trimmedId.toLowerCase()
    );
    if (duplicateId) {
      errors.employeeId = "An employee with this ID already exists.";
    }
  }

  if (data.fullName.trim().length < 2) {
    errors.fullName = "Full name must be at least 2 characters.";
  }

  const trimmedEmail = data.email.trim();
  if (!trimmedEmail) {
    errors.email = "Email address is required.";
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = "Enter a valid email address.";
  } else {
    const duplicateEmail = existingEmployees.some(
      (emp) =>
        emp.id !== editingId &&
        emp.email.trim().toLowerCase() === trimmedEmail.toLowerCase()
    );
    if (duplicateEmail) {
      errors.email = "An employee with this email already exists.";
    }
  }

  if (!data.phone.trim()) {
    errors.phone = "Phone number is required.";
  } else if (!isValidPhoneDigits(data.phone)) {
    errors.phone = "Enter a valid phone number (7–15 digits).";
  }

  if (
    data.emergencyContactNumber.trim() &&
    !isValidPhoneDigits(data.emergencyContactNumber)
  ) {
    errors.emergencyContactNumber = "Enter a valid emergency contact (7–15 digits).";
  }

  if (!data.jobTitle.trim()) {
    errors.jobTitle = "Job title is required.";
  }

  if (!data.startDate) {
    errors.startDate = "Start date is required.";
  }

  const trimmedSalary = data.salary.trim();
  if (trimmedSalary) {
    const numericSalary = Number(trimmedSalary);
    if (Number.isNaN(numericSalary) || numericSalary < 0) {
      errors.salary = "Salary must be a valid non-negative number.";
    }
  }

  return errors;
}
