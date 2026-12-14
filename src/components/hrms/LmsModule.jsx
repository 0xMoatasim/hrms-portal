"use client";

import { useState } from "react";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { Tag } from "primereact/tag";
import { PrimeProgress, SectionCard } from "@/components/hrms/PrimeUiHelpers";
import { apiFetch } from "@/lib/apiClient";

const CATEGORY_OPTIONS = [
  { label: "Compliance", value: "Compliance" },
  { label: "Engineering", value: "Engineering" },
  { label: "Leadership", value: "Leadership" },
];

export function LmsModule({ data, employeeName, isAdmin = false, onRefresh }) {
  const [filter, setFilter] = useState("All");
  const [activeCert, setActiveCert] = useState(null);

  const [courseTitle, setCourseTitle] = useState("");
  const [courseCategory, setCourseCategory] = useState("Compliance");
  const [mandatoryFlag, setMandatoryFlag] = useState(true);

  const visibleCourses = data.courses.filter((course) => {
    if (filter === "Compliance") return course.mandatory;
    if (filter === "Elective") return !course.mandatory;
    return true;
  });

  async function advanceCourse(course) {
    await apiFetch("/api/lms", {
      method: "PATCH",
      body: JSON.stringify({ courseId: course.id }),
    });
    await onRefresh();
  }

  async function handleCreateCourse(event) {
    event.preventDefault();
    if (!courseTitle.trim()) return;
    await apiFetch("/api/lms", {
      method: "POST",
      body: JSON.stringify({
        title: courseTitle.trim(),
        category: courseCategory,
        durationHours: 2,
        mandatory: mandatoryFlag,
      }),
    });
    setCourseTitle("");
    await onRefresh();
  }

  const mandatoryCourses = data.courses.filter((c) => c.mandatory);
  const completedMandatory = mandatoryCourses.filter(
    (c) => c.status === "Completed"
  ).length;

  return (
    <div className="space-y-6">
      {isAdmin && (
        <SectionCard
          title="Add Training Course (Admin)"
          subtitle="Publish new compliance or elective learning courses"
        >
          <form
            onSubmit={handleCreateCourse}
            className="grid grid-cols-1 gap-3 sm:grid-cols-12"
          >
            <div className="sm:col-span-5">
              <InputText
                placeholder="Course Title"
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                className="w-full"
              />
            </div>
            <div className="sm:col-span-3">
              <Dropdown
                value={courseCategory}
                options={CATEGORY_OPTIONS}
                onChange={(e) => setCourseCategory(e.value)}
                className="w-full"
              />
            </div>
            <div className="sm:col-span-2">
              <Dropdown
                value={mandatoryFlag}
                options={[
                  { label: "Mandatory", value: true },
                  { label: "Elective", value: false },
                ]}
                onChange={(e) => setMandatoryFlag(e.value)}
                className="w-full"
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" label="Add Course" icon="pi pi-plus" className="w-full" />
            </div>
          </form>
        </SectionCard>
      )}

      <SectionCard
        title="Courses & Mandatory Compliance Training"
        subtitle={`Compliance completion: ${completedMandatory}/${mandatoryCourses.length} mandatory courses`}
        action={
          <div className="flex gap-1.5">
            {["All", "Compliance", "Elective"].map((tab) => (
              <Button
                key={tab}
                type="button"
                label={tab}
                size="small"
                outlined={filter !== tab}
                onClick={() => setFilter(tab)}
              />
            ))}
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleCourses.map((course) => (
            <div
              key={course.id}
              className="flex flex-col justify-between rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Tag value={course.category} severity="info" />
                    {course.mandatory && (
                      <Tag value="Mandatory" severity="danger" />
                    )}
                  </div>
                  <Tag
                    value={course.status}
                    severity={
                      course.status === "Completed"
                        ? "success"
                        : course.status === "In Progress"
                          ? "warning"
                          : "secondary"
                    }
                    rounded
                  />
                </div>

                <h4 className="mt-2.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {course.title}
                </h4>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Duration: {course.durationHours} hrs
                  {course.dueDate ? ` · Due: ${course.dueDate}` : ""}
                </p>

                <div className="mt-3">
                  <PrimeProgress value={course.progressPercent} label="Completion" />
                </div>
              </div>

              <div className="mt-4">
                {course.status === "Completed" ? (
                  <Button
                    type="button"
                    label="Completed"
                    icon="pi pi-check-circle"
                    size="small"
                    severity="success"
                    outlined
                    disabled
                    className="w-full"
                  />
                ) : (
                  <Button
                    type="button"
                    label={
                      course.progressPercent === 0
                        ? "Start Course (+25%)"
                        : "Complete Next Module (+25%)"
                    }
                    icon="pi pi-play"
                    size="small"
                    className="w-full"
                    onClick={() => advanceCourse(course)}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Earned Certifications"
        subtitle="Verified credentials earned through LMS completion"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {data.certifications.map((cert) => (
            <div
              key={cert.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <div>
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {cert.title}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {cert.issuer} · Issued {cert.issuedDate}
                </p>
                <p className="mt-1 font-mono text-[11px] text-blue-600 dark:text-blue-400">
                  ID: {cert.credentialId}
                </p>
              </div>
              <Button
                type="button"
                label="View"
                size="small"
                outlined
                onClick={() => setActiveCert(cert)}
              />
            </div>
          ))}
        </div>
      </SectionCard>

      <Dialog
        header="Certificate of Completion"
        visible={Boolean(activeCert)}
        style={{ width: "min(94vw, 34rem)" }}
        onHide={() => setActiveCert(null)}
      >
        {activeCert && (
          <div className="space-y-4 rounded-xl border border-blue-200 bg-blue-50/40 p-6 text-center dark:border-blue-900 dark:bg-blue-950/20">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              {activeCert.title}
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-300">
              Awarded to <strong>{employeeName}</strong> by {activeCert.issuer}
            </p>
            <p className="font-mono text-xs text-zinc-500">
              Credential {activeCert.credentialId} · Issued {activeCert.issuedDate}
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <Button
                type="button"
                label="Print Certificate"
                icon="pi pi-print"
                size="small"
                outlined
                onClick={() => window.print()}
              />
              <Button
                type="button"
                label="Close"
                size="small"
                severity="secondary"
                text
                onClick={() => setActiveCert(null)}
              />
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
