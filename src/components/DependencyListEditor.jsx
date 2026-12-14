"use client";

import { Button } from "primereact/button";
import { Card } from "primereact/card";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { Tag } from "primereact/tag";
import { FormField } from "@/components/FormField";
import { PhoneInputWithCountryCode } from "@/components/PhoneInputWithCountryCode";
import {
  createEmptyDependency,
  DEPENDENCY_RELATIONSHIPS,
} from "@/lib/constants";

const RELATIONSHIP_OPTIONS = DEPENDENCY_RELATIONSHIPS.map((rel) => ({
  label: rel,
  value: rel,
}));

export function DependencyListEditor({
  dependencies,
  onChange,
  errors = {},
  sectionError,
  minCount = 0,
}) {
  function handleAddDependency() {
    onChange([...dependencies, createEmptyDependency(dependencies.length)]);
  }

  function handleRemoveDependency(id) {
    if (dependencies.length <= minCount) {
      return;
    }
    onChange(dependencies.filter((dep) => dep.id !== id));
  }

  function updateDependency(id, field, value) {
    onChange(
      dependencies.map((dep) =>
        dep.id === id ? { ...dep, [field]: value } : dep
      )
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Dependents
          </h3>
          {minCount > 0 && (
            <Tag value={`Min ${minCount} required`} severity="secondary" />
          )}
        </div>

        <Button
          type="button"
          label="Add Dependent"
          icon="pi pi-plus"
          size="small"
          outlined
          onClick={handleAddDependency}
        />
      </div>

      {sectionError && (
        <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
          {sectionError}
        </p>
      )}

      {dependencies.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 px-4 py-5 text-center dark:border-zinc-800">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            No dependents added yet. Click &ldquo;+ Add Dependent&rdquo; to add one.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {dependencies.map((dep, index) => {
            const depErrors = errors[dep.id] ?? {};
            const canRemove = dependencies.length > minCount;

            return (
              <Card
                key={dep.id}
                className="border border-zinc-200 shadow-none dark:border-zinc-800"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Dependency {index + 1}
                  </span>
                  {canRemove && (
                    <Button
                      type="button"
                      label="Remove"
                      icon="pi pi-trash"
                      size="small"
                      severity="danger"
                      text
                      onClick={() => handleRemoveDependency(dep.id)}
                    />
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField
                    id={`dep-name-${dep.id}`}
                    label="Name"
                    required
                    error={depErrors.name}
                  >
                    <InputText
                      id={`dep-name-${dep.id}`}
                      type="text"
                      placeholder="Full name"
                      value={dep.name}
                      onChange={(e) =>
                        updateDependency(dep.id, "name", e.target.value)
                      }
                      invalid={Boolean(depErrors.name)}
                      className="w-full"
                    />
                  </FormField>

                  <FormField
                    id={`dep-rel-${dep.id}`}
                    label="Relationship"
                    required
                    error={depErrors.relationship}
                  >
                    <Dropdown
                      inputId={`dep-rel-${dep.id}`}
                      value={dep.relationship}
                      options={RELATIONSHIP_OPTIONS}
                      onChange={(e) =>
                        updateDependency(dep.id, "relationship", e.value)
                      }
                      className="w-full"
                    />
                  </FormField>

                  {dep.relationship === "Other" && (
                    <div className="sm:col-span-2">
                      <FormField
                        id={`dep-custom-rel-${dep.id}`}
                        label="Specify Relationship"
                        required
                        error={depErrors.relationship}
                      >
                        <InputText
                          id={`dep-custom-rel-${dep.id}`}
                          type="text"
                          placeholder="e.g. Grandparent, Uncle"
                          value={dep.customRelationship ?? ""}
                          onChange={(e) =>
                            updateDependency(
                              dep.id,
                              "customRelationship",
                              e.target.value
                            )
                          }
                          invalid={Boolean(depErrors.relationship)}
                          className="w-full"
                        />
                      </FormField>
                    </div>
                  )}

                  <FormField
                    id={`dep-age-${dep.id}`}
                    label="Age (Optional)"
                    error={depErrors.age}
                  >
                    <InputText
                      id={`dep-age-${dep.id}`}
                      type="number"
                      min={0}
                      max={120}
                      placeholder="Optional"
                      value={dep.age}
                      onChange={(e) =>
                        updateDependency(dep.id, "age", e.target.value)
                      }
                      invalid={Boolean(depErrors.age)}
                      className="w-full"
                    />
                  </FormField>

                  <FormField
                    id={`dep-phone-${dep.id}`}
                    label="Contact Number"
                    required
                    error={depErrors.contactNumber}
                  >
                    <PhoneInputWithCountryCode
                      id={`dep-phone-${dep.id}`}
                      countryCode={dep.contactCountryCode}
                      number={dep.contactNumber}
                      onCountryCodeChange={(code) =>
                        updateDependency(dep.id, "contactCountryCode", code)
                      }
                      onNumberChange={(num) =>
                        updateDependency(dep.id, "contactNumber", num)
                      }
                      hasError={Boolean(depErrors.contactNumber)}
                      describedBy={
                        depErrors.contactNumber
                          ? `dep-phone-${dep.id}-error`
                          : undefined
                      }
                    />
                  </FormField>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
