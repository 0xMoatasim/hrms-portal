"use client";

import { useRef, useState } from "react";
import { Button } from "primereact/button";
import { Calendar } from "primereact/calendar";
import { Column } from "primereact/column";
import { DataTable } from "primereact/datatable";
import { InputTextarea } from "primereact/inputtextarea";
import { Message } from "primereact/message";
import { Tag } from "primereact/tag";
import { FormField, INPUT_BASE_CLASS } from "@/components/FormField";
import { useLocationTime } from "@/components/hrms/LocationTimeBar";
import {
  ApprovalStatusTag,
  formatLocalDate,
  parseLocalDate,
  SectionCard,
} from "@/components/hrms/PrimeUiHelpers";
import { apiFetch } from "@/lib/apiClient";
import { calculateGeoDistanceMeters } from "@/lib/hrmsStore";

export function AttendanceModule({ data, isAdmin = false, onRefresh }) {
  const locationTime = useLocationTime();
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [selfieDataUrl, setSelfieDataUrl] = useState(null);
  const [overrideCoords, setOverrideCoords] = useState(null);
  const [cameraMessage, setCameraMessage] = useState(null);

  const [customRegDate, setCustomRegDate] = useState(null);
  const [regIn, setRegIn] = useState("09:30");
  const [regOut, setRegOut] = useState("18:30");
  const [regReason, setRegReason] = useState("");
  const [regError, setRegError] = useState(null);

  const regDate = customRegDate ?? locationTime.todayIso;

  const coords = overrideCoords
    ? { lat: overrideCoords.lat, lng: overrideCoords.lng }
    : locationTime.latitude !== null && locationTime.longitude !== null
      ? { lat: locationTime.latitude, lng: locationTime.longitude }
      : { lat: data.geoFence.latitude, lng: data.geoFence.longitude };

  const geoMessage = overrideCoords
    ? overrideCoords.note
    : locationTime.latitude !== null && locationTime.longitude !== null
      ? `Synced with ${locationTime.locationLabel}`
      : "Using default office coordinates — click Detect GPS or Set Manually above.";

  const distanceMeters = calculateGeoDistanceMeters(
    coords.lat,
    coords.lng,
    data.geoFence.latitude,
    data.geoFence.longitude
  );
  const withinGeoFence = distanceMeters <= data.geoFence.radiusMeters;

  function detectDeviceGps() {
    setOverrideCoords(null);
    locationTime.detectLocation();
  }

  async function startCamera() {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraMessage("Camera API unavailable — upload a selfie image instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      setCameraActive(true);
      setCameraMessage(null);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      setCameraMessage(
        "Camera access blocked — you can upload a selfie image instead."
      );
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraActive(false);
  }

  function captureSelfie() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 320;
    canvas.height = video.videoHeight || 240;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      setSelfieDataUrl(canvas.toDataURL("image/jpeg", 0.75));
    }
    stopCamera();
  }

  function handleSelfieUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSelfieDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleCheckIn() {
    const today = locationTime.todayIso || new Date().toISOString().slice(0, 10);
    const timeStr =
      locationTime.currentTimeHm || new Date().toTimeString().slice(0, 5);

    await apiFetch("/api/attendance", {
      method: "POST",
      body: JSON.stringify({
        date: today,
        checkInTime: timeStr,
        latitude: coords.lat,
        longitude: coords.lng,
        selfieDataUrl,
        notes: withinGeoFence
          ? `Geo-tagged inside ${data.geoFence.officeName} (${locationTime.locationLabel})`
          : `Checked in ${distanceMeters}m outside geo-fence (${locationTime.locationLabel})`,
      }),
    });
    await onRefresh();
  }

  async function handleCheckOut(logId) {
    const timeStr =
      locationTime.currentTimeHm || new Date().toTimeString().slice(0, 5);
    await apiFetch("/api/attendance", {
      method: "PATCH",
      body: JSON.stringify({ id: logId, checkOutTime: timeStr }),
    });
    await onRefresh();
  }

  async function handleSubmitRegularization(event) {
    event.preventDefault();
    setRegError(null);
    if (!regDate || !regIn || !regOut || regReason.trim().length < 4) {
      setRegError("Fill date, in/out times, and a short reason.");
      return;
    }

    try {
      await apiFetch("/api/regularizations", {
        method: "POST",
        body: JSON.stringify({
          date: regDate,
          requestedIn: regIn,
          requestedOut: regOut,
          reason: regReason.trim(),
        }),
      });
      setRegReason("");
      await onRefresh();
    } catch (err) {
      setRegError(err instanceof Error ? err.message : "Regularization failed.");
    }
  }

  async function handleRegularizationStatus(id, status) {
    await apiFetch("/api/regularizations", {
      method: "PATCH",
      body: JSON.stringify({ id, status }),
    });
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <SectionCard
            title="Geo-Tagged Selfie Check-In"
            subtitle={`Geo-fence: ${data.geoFence.officeName} (${data.geoFence.radiusMeters}m radius)`}
            action={
              <Tag
                value={
                  withinGeoFence
                    ? `Inside Geo-Fence (${distanceMeters}m)`
                    : `Outside Fence (${distanceMeters}m)`
                }
                severity={withinGeoFence ? "success" : "warning"}
                rounded
              />
            }
          >
            <div className="space-y-4">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                      GPS: {coords.lat}, {coords.lng}
                    </p>
                    <p className="mt-0.5 text-zinc-500 dark:text-zinc-400">
                      {geoMessage}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      type="button"
                      label="Detect GPS"
                      icon="pi pi-map-marker"
                      size="small"
                      outlined
                      onClick={detectDeviceGps}
                    />
                    <Button
                      type="button"
                      label="Simulate HQ"
                      size="small"
                      severity="secondary"
                      outlined
                      onClick={() =>
                        setOverrideCoords({
                          lat: data.geoFence.latitude,
                          lng: data.geoFence.longitude,
                          note: "Simulated HQ Campus coordinates.",
                        })
                      }
                    />
                    <Button
                      type="button"
                      label="Simulate Remote"
                      size="small"
                      severity="warning"
                      outlined
                      onClick={() =>
                        setOverrideCoords({
                          lat: Number((data.geoFence.latitude + 0.015).toFixed(6)),
                          lng: Number((data.geoFence.longitude + 0.015).toFixed(6)),
                          note: "Simulated remote coordinates outside office radius.",
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-dashed border-zinc-300 p-4 dark:border-zinc-700">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {selfieDataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={selfieDataUrl}
                        alt="Selfie preview"
                        className="h-14 w-14 rounded-xl object-cover ring-2 ring-blue-500"
                      />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-zinc-200 text-zinc-500 dark:bg-zinc-800">
                        <i className="pi pi-camera text-lg" />
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        Selfie Verification
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {cameraMessage ??
                          (selfieDataUrl
                            ? "Selfie attached to check-in"
                            : "Capture via webcam or upload a photo")}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!cameraActive ? (
                      <Button
                        type="button"
                        label="Open Camera"
                        icon="pi pi-video"
                        size="small"
                        outlined
                        onClick={startCamera}
                      />
                    ) : (
                      <>
                        <Button
                          type="button"
                          label="Capture"
                          size="small"
                          severity="success"
                          onClick={captureSelfie}
                        />
                        <Button
                          type="button"
                          label="Close"
                          size="small"
                          severity="secondary"
                          text
                          onClick={stopCamera}
                        />
                      </>
                    )}

                    <label className="cursor-pointer rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800">
                      Upload Photo
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleSelfieUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {cameraActive && (
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="mt-3 max-h-48 w-full rounded-lg bg-black object-cover"
                  />
                )}
              </div>

              <Button
                type="button"
                label={`Clock In Now (${locationTime.currentTimeHm || "Now"} · ${
                  withinGeoFence ? "On-site HQ" : "Remote Geo-Tag"
                })`}
                icon="pi pi-sign-in"
                className="w-full"
                onClick={handleCheckIn}
              />
            </div>
          </SectionCard>
        </div>

        <div className="lg:col-span-6">
          <SectionCard
            title={
              isAdmin
                ? "Team Attendance & Regularization Approvals"
                : "Attendance Regularization"
            }
            subtitle={
              isAdmin
                ? "Submit corrections or approve/reject employee regularization requests"
                : "Request punch corrections for missed or offline check-ins"
            }
          >
            <form onSubmit={handleSubmitRegularization} className="space-y-4">
              {regError && (
                <Message severity="error" text={regError} className="w-full justify-start" />
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <FormField id="reg-date" label="Date" required>
                  <Calendar
                    inputId="reg-date"
                    value={parseLocalDate(regDate)}
                    onChange={(e) => setCustomRegDate(formatLocalDate(e.value))}
                    dateFormat="yy-mm-dd"
                    showIcon
                    className="w-full"
                    inputClassName="w-full"
                  />
                </FormField>
                <FormField id="reg-in" label="Actual In" required>
                  <input
                    id="reg-in"
                    type="time"
                    value={regIn}
                    onChange={(e) => setRegIn(e.target.value)}
                    className={INPUT_BASE_CLASS}
                  />
                </FormField>
                <FormField id="reg-out" label="Actual Out" required>
                  <input
                    id="reg-out"
                    type="time"
                    value={regOut}
                    onChange={(e) => setRegOut(e.target.value)}
                    className={INPUT_BASE_CLASS}
                  />
                </FormField>
              </div>

              <FormField id="reg-reason" label="Reason" required>
                <InputTextarea
                  id="reg-reason"
                  rows={2}
                  placeholder="Biometric error, field visit, or late punch..."
                  value={regReason}
                  onChange={(e) => setRegReason(e.target.value)}
                  className="w-full"
                />
              </FormField>

              <Button
                type="submit"
                label="Submit Regularization"
                severity="secondary"
                className="w-full"
              />
            </form>

            <div className="mt-5 space-y-2 border-t border-zinc-200 pt-4 dark:border-zinc-800">
              {data.regularizations.map((reg) => (
                <div
                  key={reg.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-zinc-50 px-3 py-2 text-xs dark:bg-zinc-900"
                >
                  <div>
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">
                      {reg.employeeName ? `${reg.employeeName} · ` : ""}
                      {reg.date} ({reg.requestedIn} – {reg.requestedOut})
                    </p>
                    <p className="text-zinc-500 dark:text-zinc-400">{reg.reason}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <ApprovalStatusTag status={reg.status} />
                    {isAdmin && reg.status === "Pending" && (
                      <>
                        <Button
                          type="button"
                          label="Approve"
                          size="small"
                          severity="success"
                          outlined
                          onClick={() => handleRegularizationStatus(reg.id, "Approved")}
                        />
                        <Button
                          type="button"
                          label="Reject"
                          size="small"
                          severity="danger"
                          outlined
                          onClick={() => handleRegularizationStatus(reg.id, "Rejected")}
                        />
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>

      <SectionCard
        title="Weekly Shift Schedule"
        subtitle="Assigned shifts, timings, and work locations"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          {data.shiftSchedules.map((shift) => (
            <div
              key={shift.id}
              className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {shift.day}
                </p>
                <Tag
                  value={shift.mode}
                  severity={
                    shift.mode === "On-site"
                      ? "info"
                      : shift.mode === "Hybrid"
                        ? "warning"
                        : "success"
                  }
                />
              </div>
              <p className="mt-1 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                {shift.startTime} – {shift.endTime}
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {shift.shiftName} · {shift.location}
              </p>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Recent Geo-Tagged Check-Ins">
        <DataTable
          value={data.attendanceLogs}
          dataKey="id"
          responsiveLayout="scroll"
          size="small"
        >
          <Column field="employeeName" header="Employee" />
          <Column field="date" header="Date" />
          <Column
            header="In / Out"
            body={(log) => (
              <span className="font-mono text-xs">
                {log.checkInTime} → {log.checkOutTime ?? "Active"}
              </span>
            )}
          />
          <Column
            header="Geo-Tag"
            body={(log) => (
              <span className="font-mono text-xs text-zinc-500">
                {log.latitude}, {log.longitude} ({log.distanceMeters}m)
              </span>
            )}
          />
          <Column
            header="Fence"
            body={(log) => (
              <Tag
                value={log.withinGeoFence ? "Verified" : "Remote"}
                severity={log.withinGeoFence ? "success" : "warning"}
                rounded
              />
            )}
          />
          <Column
            header="Selfie"
            body={(log) =>
              log.selfieDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={log.selfieDataUrl}
                  alt="Check-in selfie"
                  className="h-8 w-8 rounded-full object-cover"
                />
              ) : (
                <span className="text-xs text-zinc-400">Default</span>
              )
            }
          />
          <Column
            header="Action"
            body={(log) =>
              !log.checkOutTime ? (
                <Button
                  type="button"
                  label="Clock Out"
                  size="small"
                  severity="secondary"
                  outlined
                  onClick={() => handleCheckOut(log.id)}
                />
              ) : (
                <span className="text-xs text-zinc-400">Logged</span>
              )
            }
          />
        </DataTable>
      </SectionCard>
    </div>
  );
}
