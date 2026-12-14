"use client";

import { useMemo, useState } from "react";
import { OrganizationChart } from "primereact/organizationchart";
import { TabPanel, TabView } from "primereact/tabview";
import { Tag } from "primereact/tag";
import { EmployeeManager } from "@/components/EmployeeManager";
import { SectionCard } from "@/components/hrms/PrimeUiHelpers";

export function DirectoryOrgModule({ users = [], isAdmin = false, onRefresh }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedNode, setSelectedNode] = useState(null);

  const orgTree = useMemo(() => {
    const execNode = {
      name: "Arjun Mehta",
      role: "Chief Executive Officer",
      department: "Executive",
      email: "admin@hrms.com",
      employeeId: "EMP-001",
    };

    const engLead = {
      name: "Meera Kapoor",
      role: "VP of Engineering",
      department: "Engineering",
      email: "meera.kapoor@company.com",
    };

    const peopleLead = {
      name: "Ananya Rao",
      role: "Head of HR & People Ops",
      department: "Human Resources",
      email: "ananya.rao@company.com",
    };

    const finLead = {
      name: "Vikram Seth",
      role: "VP of Finance & Ops",
      department: "Finance",
      email: "vikram.seth@company.com",
    };

    const engReports = [];
    const hrReports = [];
    const finReports = [];

    for (const emp of users) {
      const node = {
        expanded: true,
        label: emp.fullName,
        data: {
          name: emp.fullName,
          role: emp.jobTitle || "Employee",
          department: emp.department,
          email: emp.email,
          employeeId: emp.employeeId || "ID Pending",
        },
      };

      if (emp.department === "Human Resources") {
        hrReports.push(node);
      } else if (
        emp.department === "Finance" ||
        emp.department === "Operations"
      ) {
        finReports.push(node);
      } else {
        engReports.push(node);
      }
    }

    return [
      {
        expanded: true,
        label: execNode.name,
        data: execNode,
        children: [
          {
            expanded: true,
            label: engLead.name,
            data: engLead,
            children: engReports,
          },
          {
            expanded: true,
            label: peopleLead.name,
            data: peopleLead,
            children: hrReports,
          },
          {
            expanded: true,
            label: finLead.name,
            data: finLead,
            children: finReports,
          },
        ],
      },
    ];
  }, [users]);

  const selectedPerson = selectedNode?.data ?? null;

  return (
    <div className="space-y-6">
      <TabView
        activeIndex={activeIndex}
        onTabChange={(e) => setActiveIndex(e.index)}
      >
        <TabPanel header="Employee Directory" leftIcon="pi pi-users mr-2">
          {isAdmin ? (
            <EmployeeManager
              initialUsers={users}
              onRefreshWorkspace={onRefresh}
            />
          ) : (
            <SectionCard
              title={`Employee Directory (${users.length})`}
              subtitle="Read-only directory view (Admin access required to add/edit/delete records)"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {users.map((emp) => (
                  <div
                    key={emp.id}
                    className="rounded-xl border border-zinc-200 p-3.5 text-xs dark:border-zinc-800"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-zinc-500">
                        {emp.employeeId || "ID Pending"}
                      </span>
                      <Tag
                        value={emp.status}
                        severity={emp.status === "ACTIVE" ? "success" : "secondary"}
                        rounded
                      />
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {emp.fullName}
                    </p>
                    <p className="text-zinc-500">
                      {emp.jobTitle} · {emp.department}
                    </p>
                    <p className="mt-1 text-zinc-600 dark:text-zinc-400">
                      {emp.email}
                    </p>
                  </div>
                ))}
              </div>
            </SectionCard>
          )}
        </TabPanel>

        <TabPanel header="Interactive Org Chart" leftIcon="pi pi-sitemap mr-2">
          <div className="space-y-6 pt-2">
            <SectionCard
              title="Interactive Organization Chart"
              subtitle="Click any member card to inspect role details or expand reporting lines"
            >
              <div className="overflow-x-auto pb-4">
                <OrganizationChart
                  value={orgTree}
                  selectionMode="single"
                  selection={selectedNode}
                  onSelectionChange={(e) => setSelectedNode(e.data ?? null)}
                  nodeTemplate={(node) => {
                    const info = node.data;
                    return (
                      <div className="min-w-36 px-2 py-1 text-center">
                        <p className="text-xs font-bold">
                          {info?.name ?? String(node.label)}
                        </p>
                        <p className="mt-0.5 text-[11px] opacity-80">
                          {info?.role}
                        </p>
                        <Tag value={info?.department} severity="info" className="mt-1" />
                      </div>
                    );
                  }}
                />
              </div>
            </SectionCard>

            {selectedPerson && (
              <SectionCard title="Selected Org Member">
                <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
                  <div>
                    <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {selectedPerson.name}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {selectedPerson.role} · {selectedPerson.department}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    {selectedPerson.employeeId && (
                      <Tag
                        value={selectedPerson.employeeId}
                        severity="secondary"
                        className="font-mono"
                      />
                    )}
                    {selectedPerson.email && (
                      <span className="text-zinc-600 dark:text-zinc-300">
                        {selectedPerson.email}
                      </span>
                    )}
                  </div>
                </div>
              </SectionCard>
            )}
          </div>
        </TabPanel>
      </TabView>
    </div>
  );
}
