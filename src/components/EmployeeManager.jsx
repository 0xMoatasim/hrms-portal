"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Toast } from "primereact/toast";
import { EmployeeDirectory } from "@/components/EmployeeDirectory";
import { EmployeeForm } from "@/components/EmployeeForm";
import { apiFetch } from "@/lib/apiClient";
import {
  EMPTY_BANK_DETAILS,
  EMPTY_EMPLOYEE_FORM,
  validateEmployeeForm,
} from "@/lib/constants";
import { employeesToCsv, generateNextEmployeeId } from "@/lib/employeeStorage";

function mapApiUserToEmployee(user) {
  return {
    id: user.id,
    employeeId: user.employeeId || "",
    fullName: user.fullName || "",
    email: user.email || "",
    phoneCountryCode: user.phone?.countryCode || "+91",
    phone: user.phone?.number || "",
    dob: user.dob || "",
    address: user.address || "",
    emergencyContactCountryCode: user.emergencyContact?.countryCode || "+91",
    emergencyContactNumber: user.emergencyContact?.number || "",
    department: user.department || "Engineering",
    jobTitle: user.jobTitle || "Employee",
    employmentType: user.employmentType || "Full-time",
    workMode: user.workMode || "Hybrid",
    startDate: user.startDate || "",
    salary: user.annualSalary ? String(user.annualSalary) : "",
    status: user.status === "INACTIVE" ? "Inactive" : "Active",
    dependencies: Array.isArray(user.dependents)
      ? user.dependents.map((d, idx) => ({
          id: d._id || d.id || `dep-${idx}`,
          name: d.name || "",
          relationship: d.relationship || "Spouse",
          customRelationship: d.customRelationship || "",
          age: d.age || "",
          contactCountryCode: d.countryCode || d.contactCountryCode || "+91",
          contactNumber: d.contactNumber || "",
        }))
      : [],
    bankDetails: {
      bankName: user.bankDetails?.bankName || "",
      accountHolderName: user.bankDetails?.accountHolderName || "",
      accountNumber: user.bankDetails?.accountNumber || "",
      ifscOrRoutingCode: user.bankDetails?.ifscCode || "",
    },
    notes: user.notes || "",
  };
}

function toFormData(employee) {
  return {
    employeeId: employee.employeeId,
    fullName: employee.fullName,
    email: employee.email,
    phoneCountryCode: employee.phoneCountryCode ?? "+91",
    phone: employee.phone,
    dob: employee.dob ?? "",
    address: employee.address ?? "",
    emergencyContactCountryCode: employee.emergencyContactCountryCode ?? "+91",
    emergencyContactNumber: employee.emergencyContactNumber ?? "",
    department: employee.department,
    jobTitle: employee.jobTitle,
    employmentType: employee.employmentType,
    workMode: employee.workMode,
    startDate: employee.startDate,
    salary: employee.salary,
    status: employee.status,
    dependencies: Array.isArray(employee.dependencies)
      ? employee.dependencies
      : [],
    bankDetails: employee.bankDetails ?? { ...EMPTY_BANK_DETAILS },
    notes: employee.notes,
  };
}

export function EmployeeManager({ initialUsers, onRefreshWorkspace }) {
  const toastRef = useRef(null);
  const [fetchedEmployees, setFetchedEmployees] = useState([]);

  const [formData, setFormData] = useState(EMPTY_EMPLOYEE_FORM);
  const [customEmployeeId, setCustomEmployeeId] = useState(null);
  const [errors, setErrors] = useState({});
  const [editingId, setEditingId] = useState(null);

  const loadUsers = useCallback(async () => {
    try {
      const res = await apiFetch("/api/users");
      setFetchedEmployees((res.users || []).map(mapApiUserToEmployee));
    } catch (err) {
      toastRef.current?.show({
        severity: "error",
        summary: "Load Failed",
        detail: err instanceof Error ? err.message : "Could not load directory.",
        life: 4000,
      });
    }
  }, []);

  useEffect(() => {
    if (!Array.isArray(initialUsers)) {
      const timer = window.setTimeout(() => {
        loadUsers();
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [initialUsers, loadUsers]);

  const employees = Array.isArray(initialUsers)
    ? initialUsers.map(mapApiUserToEmployee)
    : fetchedEmployees;

  const effectiveFormData = {
    ...formData,
    employeeId: customEmployeeId ?? generateNextEmployeeId(employees),
  };

  const activeCount = employees.filter((e) => e.status === "Active").length;
  const departmentCount = new Set(employees.map((e) => e.department)).size;

  function showToast(severity, summary, detail) {
    toastRef.current?.show({ severity, summary, detail, life: 4000 });
  }

  function resetToNewForm() {
    setEditingId(null);
    setErrors({});
    setCustomEmployeeId(null);
    setFormData(EMPTY_EMPLOYEE_FORM);
  }

  function handleFieldChange(field, value) {
    if (field === "employeeId") {
      setCustomEmployeeId(value);
    } else {
      setFormData((prev) => ({ ...prev, [field]: value }));
    }
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const validationErrors = validateEmployeeForm(
      effectiveFormData,
      employees,
      editingId
    );
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      showToast("warn", "Validation Error", "Please review the highlighted fields.");
      return;
    }

    try {
      if (editingId) {
        await apiFetch(`/api/users/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(effectiveFormData),
        });
        showToast(
          "success",
          "Record Updated",
          `Updated details for ${effectiveFormData.fullName}.`
        );
      } else {
        await apiFetch("/api/users", {
          method: "POST",
          body: JSON.stringify(effectiveFormData),
        });
        showToast(
          "success",
          "Employee Saved",
          `Saved ${effectiveFormData.fullName} (${effectiveFormData.employeeId}).`
        );
      }

      resetToNewForm();
      await loadUsers();
      if (onRefreshWorkspace) await onRefreshWorkspace();
    } catch (err) {
      showToast(
        "error",
        "Save Failed",
        err instanceof Error ? err.message : "Could not save employee."
      );
    }
  }

  function handleEdit(employee) {
    setEditingId(employee.id);
    setErrors({});
    setCustomEmployeeId(employee.employeeId);
    setFormData(toFormData(employee));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id) {
    try {
      await apiFetch(`/api/users/${id}`, { method: "DELETE" });
      if (editingId === id) resetToNewForm();
      await loadUsers();
      if (onRefreshWorkspace) await onRefreshWorkspace();
      showToast("info", "Record Removed", "Deleted employee record from MongoDB.");
    } catch (err) {
      showToast(
        "error",
        "Delete Failed",
        err instanceof Error ? err.message : "Could not delete employee."
      );
    }
  }

  function handleExportCsv() {
    if (employees.length === 0) return;
    const csv = employeesToCsv(employees);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `employees-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Toast ref={toastRef} />

      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            HR Directory
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Employee Details Manager
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
            Add, validate, search, edit, and export employee records persisted in MongoDB.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-950">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Total</p>
            <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {employees.length}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-950">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Active</p>
            <p className="text-lg font-semibold text-emerald-600 dark:text-emerald-400">
              {activeCount}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-950">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Departments</p>
            <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {departmentCount}
            </p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <EmployeeForm
            formData={effectiveFormData}
            errors={errors}
            isEditing={editingId !== null}
            onFieldChange={handleFieldChange}
            onSubmit={handleSubmit}
            onReset={resetToNewForm}
            onCancelEdit={resetToNewForm}
          />
        </div>

        <div className="lg:col-span-6">
          <EmployeeDirectory
            employees={employees}
            editingId={editingId}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onClearAll={() => {}}
            onExportCsv={handleExportCsv}
          />
        </div>
      </div>
    </div>
  );
}
