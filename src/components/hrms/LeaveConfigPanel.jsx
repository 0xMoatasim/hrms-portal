"use client";

import { useState } from "react";
import { Button } from "primereact/button";
import { Calendar } from "primereact/calendar";
import { Column } from "primereact/column";
import { DataTable } from "primereact/datatable";
import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import { InputSwitch } from "primereact/inputswitch";
import { InputText } from "primereact/inputtext";
import { Message } from "primereact/message";
import { MultiSelect } from "primereact/multiselect";
import { Tag } from "primereact/tag";
import { FormField } from "@/components/FormField";
import {
  formatLocalDate,
  parseLocalDate,
  SectionCard,
} from "@/components/hrms/PrimeUiHelpers";
import { apiFetch } from "@/lib/apiClient";

const UNIT_OPTIONS = [
  { label: "Full Day", value: "Full Day" },
  { label: "Half Day", value: "Half Day" },
  { label: "Hours", value: "Hours" },
];

const ACCRUAL_OPTIONS = [
  { label: "Upfront", value: "Upfront" },
  { label: "Monthly", value: "Monthly" },
  { label: "Quarterly", value: "Quarterly" },
];

const HOLIDAY_TYPE_OPTIONS = [
  { label: "Public", value: "Public" },
  { label: "Optional", value: "Optional" },
];

const APPLICABLE_LOCATION_OPTIONS = [
  { label: "ALL Locations", value: "ALL" },
  { label: "Telangana", value: "Telangana" },
  { label: "Maharashtra", value: "Maharashtra" },
  { label: "Karnataka", value: "Karnataka" },
  { label: "Delhi", value: "Delhi" },
  { label: "Remote", value: "Remote" },
];

const EXCLUDED_LOCATION_OPTIONS = APPLICABLE_LOCATION_OPTIONS.filter(
  (o) => o.value !== "ALL"
);

const EMPTY_LEAVE_TYPE = {
  id: null,
  code: "",
  name: "",
  isPaid: true,
  unit: "Full Day",
  annualQuota: 12,
  accrualType: "Upfront",
  carryForwardMax: 0,
  maxBalanceCap: 30,
  negativeAllowed: false,
  sandwichRule: false,
  requiresAttachmentAfterDays: 0,
  active: true,
};

const EMPTY_HOLIDAY = {
  id: null,
  name: "",
  date: "",
  type: "Public",
  applicableLocations: ["ALL"],
  excludedLocations: [],
};

export function LeaveConfigPanel({
  leaveTypes = [],
  holidays = [],
  onRefresh,
}) {
  const [error, setError] = useState(null);
  const [ltDialogOpen, setLtDialogOpen] = useState(false);
  const [ltForm, setLtForm] = useState(EMPTY_LEAVE_TYPE);

  const [holDialogOpen, setHolDialogOpen] = useState(false);
  const [holForm, setHolForm] = useState(EMPTY_HOLIDAY);

  function openNewLeaveType() {
    setError(null);
    setLtForm(EMPTY_LEAVE_TYPE);
    setLtDialogOpen(true);
  }

  function openEditLeaveType(row) {
    setError(null);
    setLtForm({ ...EMPTY_LEAVE_TYPE, ...row });
    setLtDialogOpen(true);
  }

  async function saveLeaveType(event) {
    event.preventDefault();
    setError(null);
    try {
      await apiFetch("/api/admin/leave-config", {
        method: ltForm.id ? "PUT" : "POST",
        body: JSON.stringify({ kind: "leaveType", ...ltForm }),
      });
      setLtDialogOpen(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save leave type.");
    }
  }

  async function deleteLeaveType(id) {
    setError(null);
    try {
      await apiFetch(
        `/api/admin/leave-config?kind=leaveType&id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete leave type.");
    }
  }

  function openNewHoliday() {
    setError(null);
    setHolForm(EMPTY_HOLIDAY);
    setHolDialogOpen(true);
  }

  function openEditHoliday(row) {
    setError(null);
    setHolForm({
      id: row.id,
      name: row.name,
      date: row.date,
      type: row.type || "Public",
      applicableLocations:
        Array.isArray(row.applicableLocations) &&
        row.applicableLocations.length > 0
          ? row.applicableLocations
          : ["ALL"],
      excludedLocations: Array.isArray(row.excludedLocations)
        ? row.excludedLocations
        : [],
    });
    setHolDialogOpen(true);
  }

  async function saveHoliday(event) {
    event.preventDefault();
    setError(null);
    try {
      await apiFetch("/api/admin/leave-config", {
        method: holForm.id ? "PUT" : "POST",
        body: JSON.stringify({ kind: "holiday", ...holForm }),
      });
      setHolDialogOpen(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save holiday.");
    }
  }

  async function deleteHoliday(id) {
    setError(null);
    try {
      await apiFetch(
        `/api/admin/leave-config?kind=holiday&id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete holiday.");
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <Message severity="error" text={error} className="w-full justify-start" />
      )}

      {/* Sub-panel 1: Leave Types & Policy Rules */}
      <SectionCard
        title="Leave Types & Policy Rules"
        subtitle="Configure quotas, accrual cadence, carry-forward, sandwich rule, and negative balance policies"
        action={
          <Button
            type="button"
            label="Add Leave Type"
            icon="pi pi-plus"
            size="small"
            onClick={openNewLeaveType}
          />
        }
      >
        <DataTable
          value={leaveTypes}
          dataKey="id"
          responsiveLayout="scroll"
          size="small"
        >
          <Column field="code" header="Code" />
          <Column field="name" header="Leave Type" />
          <Column
            header="Paid"
            body={(row) => (
              <Tag
                value={row.isPaid ? "Paid" : "Unpaid"}
                severity={row.isPaid ? "success" : "secondary"}
              />
            )}
          />
          <Column field="annualQuota" header="Quota" />
          <Column field="accrualType" header="Accrual" />
          <Column field="carryForwardMax" header="CF Max" />
          <Column
            header="Sandwich"
            body={(row) => (
              <Tag
                value={row.sandwichRule ? "On" : "Off"}
                severity={row.sandwichRule ? "warning" : "info"}
              />
            )}
          />
          <Column
            header="Negative"
            body={(row) => (row.negativeAllowed ? "Yes" : "No")}
          />
          <Column
            header="Status"
            body={(row) => (
              <Tag
                value={row.active ? "Active" : "Inactive"}
                severity={row.active ? "success" : "secondary"}
                rounded
              />
            )}
          />
          <Column
            header="Actions"
            body={(row) => (
              <div className="flex gap-1.5">
                <Button
                  type="button"
                  icon="pi pi-pencil"
                  size="small"
                  outlined
                  aria-label={`Edit ${row.name}`}
                  onClick={() => openEditLeaveType(row)}
                />
                <Button
                  type="button"
                  icon="pi pi-trash"
                  size="small"
                  severity="danger"
                  outlined
                  aria-label={`Delete ${row.name}`}
                  onClick={() => deleteLeaveType(row.id)}
                />
              </div>
            )}
          />
        </DataTable>
      </SectionCard>

      {/* Sub-panel 2: Regional Holiday Calendar */}
      <SectionCard
        title="Regional Holiday Calendar"
        subtitle="Scope holidays by Applicable Locations and Excluded Locations (e.g., Telangana vs. Maharashtra)"
        action={
          <Button
            type="button"
            label="Add Regional Holiday"
            icon="pi pi-plus"
            size="small"
            onClick={openNewHoliday}
          />
        }
      >
        <DataTable
          value={holidays}
          dataKey="id"
          responsiveLayout="scroll"
          size="small"
        >
          <Column field="name" header="Holiday" />
          <Column field="date" header="Date" />
          <Column
            header="Type"
            body={(row) => (
              <Tag
                value={row.type}
                severity={row.type === "Public" ? "info" : "secondary"}
              />
            )}
          />
          <Column
            header="Applicable Locations"
            body={(row) => (
              <div className="flex flex-wrap gap-1">
                {(row.applicableLocations?.length
                  ? row.applicableLocations
                  : ["ALL"]
                ).map((loc) => (
                  <Tag key={loc} value={loc} severity="success" />
                ))}
              </div>
            )}
          />
          <Column
            header="Excluded Locations"
            body={(row) =>
              row.excludedLocations?.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {row.excludedLocations.map((loc) => (
                    <Tag key={loc} value={loc} severity="danger" />
                  ))}
                </div>
              ) : (
                <span className="text-xs text-zinc-400">None</span>
              )
            }
          />
          <Column
            header="Actions"
            body={(row) => (
              <div className="flex gap-1.5">
                <Button
                  type="button"
                  icon="pi pi-pencil"
                  size="small"
                  outlined
                  aria-label={`Edit ${row.name}`}
                  onClick={() => openEditHoliday(row)}
                />
                <Button
                  type="button"
                  icon="pi pi-trash"
                  size="small"
                  severity="danger"
                  outlined
                  aria-label={`Delete ${row.name}`}
                  onClick={() => deleteHoliday(row.id)}
                />
              </div>
            )}
          />
        </DataTable>
      </SectionCard>

      {/* Leave Type Create/Edit Modal */}
      <Dialog
        header={ltForm.id ? "Edit Leave Type Policy" : "Create Leave Type Policy"}
        visible={ltDialogOpen}
        style={{ width: "min(95vw, 38rem)" }}
        onHide={() => setLtDialogOpen(false)}
      >
        <form onSubmit={saveLeaveType} className="space-y-4 pt-1">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="lt-code" label="Code" required>
              <InputText
                id="lt-code"
                placeholder="CL"
                value={ltForm.code}
                onChange={(e) =>
                  setLtForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))
                }
                disabled={Boolean(ltForm.id)}
                className="w-full font-mono uppercase"
              />
            </FormField>
            <FormField id="lt-name" label="Name" required>
              <InputText
                id="lt-name"
                placeholder="Casual Leave"
                value={ltForm.name}
                onChange={(e) => setLtForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full"
              />
            </FormField>
            <FormField id="lt-unit" label="Unit">
              <Dropdown
                inputId="lt-unit"
                value={ltForm.unit}
                options={UNIT_OPTIONS}
                onChange={(e) => setLtForm((p) => ({ ...p, unit: e.value }))}
                className="w-full"
              />
            </FormField>
            <FormField id="lt-accrual" label="Accrual Type">
              <Dropdown
                inputId="lt-accrual"
                value={ltForm.accrualType}
                options={ACCRUAL_OPTIONS}
                onChange={(e) =>
                  setLtForm((p) => ({ ...p, accrualType: e.value }))
                }
                className="w-full"
              />
            </FormField>
            <FormField id="lt-quota" label="Annual Quota">
              <InputText
                id="lt-quota"
                type="number"
                min={0}
                value={String(ltForm.annualQuota)}
                onChange={(e) =>
                  setLtForm((p) => ({
                    ...p,
                    annualQuota: Number(e.target.value) || 0,
                  }))
                }
                className="w-full"
              />
            </FormField>
            <FormField id="lt-cf" label="Carry Forward Max">
              <InputText
                id="lt-cf"
                type="number"
                min={0}
                value={String(ltForm.carryForwardMax)}
                onChange={(e) =>
                  setLtForm((p) => ({
                    ...p,
                    carryForwardMax: Number(e.target.value) || 0,
                  }))
                }
                className="w-full"
              />
            </FormField>
            <FormField id="lt-cap" label="Max Balance Cap">
              <InputText
                id="lt-cap"
                type="number"
                min={0}
                value={String(ltForm.maxBalanceCap)}
                onChange={(e) =>
                  setLtForm((p) => ({
                    ...p,
                    maxBalanceCap: Number(e.target.value) || 0,
                  }))
                }
                className="w-full"
              />
            </FormField>
            <FormField id="lt-attach" label="Attachment After (Days)">
              <InputText
                id="lt-attach"
                type="number"
                min={0}
                value={String(ltForm.requiresAttachmentAfterDays)}
                onChange={(e) =>
                  setLtForm((p) => ({
                    ...p,
                    requiresAttachmentAfterDays: Number(e.target.value) || 0,
                  }))
                }
                className="w-full"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-200 p-3 text-xs sm:grid-cols-4 dark:border-zinc-800">
            <label className="flex items-center justify-between gap-2">
              <span>Paid</span>
              <InputSwitch
                checked={Boolean(ltForm.isPaid)}
                onChange={(e) => setLtForm((p) => ({ ...p, isPaid: e.value }))}
              />
            </label>
            <label className="flex items-center justify-between gap-2">
              <span>Sandwich Rule</span>
              <InputSwitch
                checked={Boolean(ltForm.sandwichRule)}
                onChange={(e) =>
                  setLtForm((p) => ({ ...p, sandwichRule: e.value }))
                }
              />
            </label>
            <label className="flex items-center justify-between gap-2">
              <span>Negative Bal.</span>
              <InputSwitch
                checked={Boolean(ltForm.negativeAllowed)}
                onChange={(e) =>
                  setLtForm((p) => ({ ...p, negativeAllowed: e.value }))
                }
              />
            </label>
            <label className="flex items-center justify-between gap-2">
              <span>Active</span>
              <InputSwitch
                checked={Boolean(ltForm.active)}
                onChange={(e) => setLtForm((p) => ({ ...p, active: e.value }))}
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              label="Cancel"
              severity="secondary"
              text
              onClick={() => setLtDialogOpen(false)}
            />
            <Button type="submit" label="Save Policy" icon="pi pi-check" />
          </div>
        </form>
      </Dialog>

      {/* Regional Holiday Create/Edit Modal */}
      <Dialog
        header={holForm.id ? "Edit Regional Holiday" : "Add Regional Holiday"}
        visible={holDialogOpen}
        style={{ width: "min(95vw, 34rem)" }}
        onHide={() => setHolDialogOpen(false)}
      >
        <form onSubmit={saveHoliday} className="space-y-4 pt-1">
          <FormField id="hol-name" label="Holiday Name" required>
            <InputText
              id="hol-name"
              placeholder="Telangana Formation Day"
              value={holForm.name}
              onChange={(e) => setHolForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full"
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="hol-date" label="Date" required>
              <Calendar
                inputId="hol-date"
                value={parseLocalDate(holForm.date)}
                onChange={(e) =>
                  setHolForm((p) => ({ ...p, date: formatLocalDate(e.value) }))
                }
                dateFormat="yy-mm-dd"
                showIcon
                className="w-full"
                inputClassName="w-full"
              />
            </FormField>
            <FormField id="hol-type" label="Type">
              <Dropdown
                inputId="hol-type"
                value={holForm.type}
                options={HOLIDAY_TYPE_OPTIONS}
                onChange={(e) => setHolForm((p) => ({ ...p, type: e.value }))}
                className="w-full"
              />
            </FormField>
          </div>

          <FormField id="hol-app-loc" label="Applicable Locations">
            <MultiSelect
              inputId="hol-app-loc"
              value={holForm.applicableLocations}
              options={APPLICABLE_LOCATION_OPTIONS}
              onChange={(e) =>
                setHolForm((p) => ({ ...p, applicableLocations: e.value }))
              }
              display="chip"
              placeholder="Select applicable locations"
              className="w-full"
            />
          </FormField>

          <FormField id="hol-exc-loc" label="Excluded Locations">
            <MultiSelect
              inputId="hol-exc-loc"
              value={holForm.excludedLocations}
              options={EXCLUDED_LOCATION_OPTIONS}
              onChange={(e) =>
                setHolForm((p) => ({ ...p, excludedLocations: e.value }))
              }
              display="chip"
              placeholder="Select excluded locations (optional)"
              className="w-full"
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              label="Cancel"
              severity="secondary"
              text
              onClick={() => setHolDialogOpen(false)}
            />
            <Button type="submit" label="Save Holiday" icon="pi pi-check" />
          </div>
        </form>
      </Dialog>
    </div>
  );
}
