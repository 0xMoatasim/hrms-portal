"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "primereact/button";
import { Tag } from "primereact/tag";
import { ActiveStatusBadge } from "@/components/ActiveStatusBadge";
import { EmployeeManager } from "@/components/EmployeeManager";
import { ThemeToggle } from "@/components/ThemeToggle";
import { HrmsWorkspace } from "@/components/hrms/HrmsWorkspace";
import { apiFetch } from "@/lib/apiClient";

export function WorkspaceShell() {
  const router = useRouter();
  const [workspaceView, setWorkspaceView] = useState("hrms");
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    let active = true;
    apiFetch("/api/auth/me")
      .then((res) => {
        if (!active) return;
        if (!res.user) {
          router.replace("/login");
        } else {
          setSession(res.user);
        }
      })
      .catch(() => {
        if (active) router.replace("/login");
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSignOut() {
    await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-zinc-950">
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Checking session...
        </p>
      </div>
    );
  }

  const isAdmin = session.role === "admin";

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950">
      <nav
        aria-label="Workspace Navigation"
        className="sticky top-0 z-20 border-b border-zinc-200 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white shadow-sm">
              HR
            </span>
            <div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                People &amp; Workforce HRMS
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {session.department} · {session.jobTitle}
              </p>
            </div>

            {isAdmin && (
              <div className="ml-2 flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-900/80">
                <Button
                  type="button"
                  label="HRMS Suite"
                  icon="pi pi-th-large"
                  size="small"
                  severity={workspaceView === "hrms" ? "primary" : "secondary"}
                  text={workspaceView !== "hrms"}
                  onClick={() => setWorkspaceView("hrms")}
                />
                <Button
                  type="button"
                  label="Employee Directory"
                  icon="pi pi-users"
                  size="small"
                  severity={workspaceView === "directory" ? "primary" : "secondary"}
                  text={workspaceView !== "directory"}
                  onClick={() => setWorkspaceView("directory")}
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Tag
              value={isAdmin ? "ADMIN" : "EMPLOYEE"}
              icon={isAdmin ? "pi pi-shield" : "pi pi-user"}
              severity={isAdmin ? "warning" : "info"}
              rounded
            />
            {session.accountStatus === "ACTIVE" && (
              <ActiveStatusBadge label="ACTIVE" />
            )}
            {session.emailVerified && (
              <Tag value="Verified" icon="pi pi-verified" severity="info" rounded />
            )}
            <div className="hidden text-right sm:block">
              <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                {session.fullName}{" "}
                {session.employeeId ? `(${session.employeeId})` : ""}
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {session.email}
              </p>
            </div>
            <ThemeToggle />
            <Button
              type="button"
              label="Sign Out"
              icon="pi pi-sign-out"
              size="small"
              severity="secondary"
              outlined
              onClick={handleSignOut}
            />
          </div>
        </div>
      </nav>

      <main>
        {workspaceView === "hrms" || !isAdmin ? (
          <HrmsWorkspace
            session={session}
            onSessionUpdated={(updatedUser) => setSession(updatedUser)}
          />
        ) : (
          <EmployeeManager />
        )}
      </main>
    </div>
  );
}
