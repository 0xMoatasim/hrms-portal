"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { Tag } from "primereact/tag";
import { FormField, INPUT_BASE_CLASS } from "@/components/FormField";
import {
  COMMON_TIMEZONES,
  formatDateIsoInTimeZone,
  formatDisplayDateTime,
  formatLocationFromTimeZone,
  formatTimeHmInTimeZone,
  getBrowserTimeZone,
  getLocationTimeServerSnapshot,
  getLocationTimeSnapshot,
  subscribeLocationTime,
  writeLocationTimeSettings,
} from "@/lib/locationTime";

const LocationTimeContext = createContext(null);

export function useLocationTime() {
  const ctx = useContext(LocationTimeContext);
  if (ctx) {
    return ctx;
  }
  const now = new Date();
  const tz = getBrowserTimeZone();
  return {
    mode: "auto",
    locationLabel: formatLocationFromTimeZone(tz),
    timeZone: tz,
    latitude: null,
    longitude: null,
    todayIso: formatDateIsoInTimeZone(now, tz),
    currentTimeHm: formatTimeHmInTimeZone(now, tz),
    currentYear: now.getFullYear(),
    displayDateTime: formatDisplayDateTime(now, tz),
    geoStatus: "idle",
    detectLocation: () => {},
  };
}

async function resolveCityFromCoords(lat, lng) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      { headers: { Accept: "application/json" } }
    );
    if (!res.ok) {
      return null;
    }
    const json = await res.json();
    const city =
      json.address?.city ?? json.address?.town ?? json.address?.village;
    const country = json.address?.country;
    if (city && country) {
      return `${city}, ${country}`;
    }
    if (json.address?.state && country) {
      return `${json.address.state}, ${country}`;
    }
    return country ?? null;
  } catch {
    return null;
  }
}

export function LocationTimeProvider({ children }) {
  const settings = useSyncExternalStore(
    subscribeLocationTime,
    getLocationTimeSnapshot,
    getLocationTimeServerSnapshot
  );

  const [nowMs, setNowMs] = useState(null);
  const [geoStatus, setGeoStatus] = useState("idle");
  const autoRequestedRef = useRef(false);

  const detectLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoStatus("unavailable");
      return;
    }

    setGeoStatus("detecting");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        const browserTz = getBrowserTimeZone();
        const resolvedName = await resolveCityFromCoords(lat, lng);

        setGeoStatus("granted");
        writeLocationTimeSettings({
          mode: "auto",
          locationLabel:
            resolvedName ??
            `${formatLocationFromTimeZone(browserTz)} (${lat}, ${lng})`,
          timeZone: browserTz,
          latitude: lat,
          longitude: lng,
          manualDateTime: "",
        });
      },
      () => {
        setGeoStatus("denied");
      },
      { enableHighAccuracy: false, timeout: 7000 }
    );
  }, []);

  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    const initTimer = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (settings.mode !== "auto" || autoRequestedRef.current) {
      return;
    }
    autoRequestedRef.current = true;
    const timer = window.setTimeout(() => {
      detectLocation();
    }, 100);
    return () => window.clearTimeout(timer);
  }, [settings.mode, detectLocation]);

  const activeTimeZone =
    settings.timeZone || (nowMs !== null ? getBrowserTimeZone() : "UTC");

  let effectiveDate = nowMs !== null ? new Date(nowMs) : new Date(0);
  if (settings.mode === "manual" && settings.manualDateTime) {
    const parsed = new Date(settings.manualDateTime);
    if (!Number.isNaN(parsed.getTime())) {
      effectiveDate = parsed;
    }
  }

  const resolvedLocation =
    settings.locationLabel || formatLocationFromTimeZone(activeTimeZone);

  const todayIso =
    settings.mode === "manual" && settings.manualDateTime
      ? settings.manualDateTime.slice(0, 10)
      : nowMs !== null
        ? formatDateIsoInTimeZone(effectiveDate, activeTimeZone)
        : "";

  const currentTimeHm =
    settings.mode === "manual" && settings.manualDateTime
      ? settings.manualDateTime.slice(11, 16)
      : nowMs !== null
        ? formatTimeHmInTimeZone(effectiveDate, activeTimeZone)
        : "";

  const displayDateTime =
    nowMs === null
      ? "Syncing local date & time..."
      : settings.mode === "manual" && settings.manualDateTime
        ? `${effectiveDate.toLocaleString()} (Manual)`
        : formatDisplayDateTime(effectiveDate, activeTimeZone);

  const value = {
    mode: settings.mode,
    locationLabel: resolvedLocation,
    timeZone: activeTimeZone,
    latitude: settings.latitude,
    longitude: settings.longitude,
    todayIso,
    currentTimeHm,
    currentYear:
      nowMs !== null ? effectiveDate.getFullYear() : new Date().getFullYear(),
    displayDateTime,
    geoStatus,
    detectLocation,
  };

  return (
    <LocationTimeContext.Provider value={value}>
      {children}
    </LocationTimeContext.Provider>
  );
}

export function LocationTimeBar() {
  const locationTime = useLocationTime();
  const settings = useSyncExternalStore(
    subscribeLocationTime,
    getLocationTimeSnapshot,
    getLocationTimeServerSnapshot
  );

  const [dialogVisible, setDialogVisible] = useState(false);
  const [manualLocation, setManualLocation] = useState("");
  const [manualTz, setManualTz] = useState("");
  const [manualDateTime, setManualDateTime] = useState("");

  function openManualEditor() {
    setManualLocation(locationTime.locationLabel);
    setManualTz(locationTime.timeZone);
    setManualDateTime(settings.manualDateTime || "");
    setDialogVisible(true);
  }

  function handleSaveManual(event) {
    event.preventDefault();
    writeLocationTimeSettings({
      mode: "manual",
      locationLabel:
        manualLocation.trim() || formatLocationFromTimeZone(manualTz || "UTC"),
      timeZone: manualTz || getBrowserTimeZone(),
      latitude: settings.latitude,
      longitude: settings.longitude,
      manualDateTime: manualDateTime.trim(),
    });
    setDialogVisible(false);
  }

  function handleUseAutomatic() {
    writeLocationTimeSettings({
      mode: "auto",
      locationLabel: "",
      timeZone: "",
      latitude: null,
      longitude: null,
      manualDateTime: "",
    });
    setDialogVisible(false);
    locationTime.detectLocation();
  }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white px-5 py-3.5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
              <i className="pi pi-clock text-sm" />
            </span>
            <div>
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                {locationTime.displayDateTime}
              </p>
              <p className="text-zinc-500 dark:text-zinc-400">
                <i className="pi pi-map-marker mr-1 text-[10px]" />
                {locationTime.locationLabel} ({locationTime.timeZone})
                {locationTime.latitude !== null && locationTime.longitude !== null
                  ? ` · ${locationTime.latitude}, ${locationTime.longitude}`
                  : ""}
              </p>
            </div>
          </div>

          <Tag
            value={
              locationTime.mode === "manual"
                ? "Manual Override"
                : locationTime.geoStatus === "granted"
                  ? "GPS Auto-Synced"
                  : "Auto Local Time"
            }
            severity={locationTime.mode === "manual" ? "warning" : "success"}
            rounded
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            label={
              locationTime.geoStatus === "detecting"
                ? "Detecting..."
                : "Detect Location"
            }
            icon="pi pi-compass"
            size="small"
            outlined
            onClick={locationTime.detectLocation}
          />
          <Button
            type="button"
            label="Set Manually"
            icon="pi pi-pencil"
            size="small"
            severity="secondary"
            outlined
            onClick={openManualEditor}
          />
        </div>
      </div>

      <Dialog
        header="Set Location & Date/Time Manually"
        visible={dialogVisible}
        style={{ width: "min(94vw, 34rem)" }}
        onHide={() => setDialogVisible(false)}
      >
        <form onSubmit={handleSaveManual} className="space-y-4 pt-1">
          <FormField id="manual-loc-label" label="City / Office Location">
            <InputText
              id="manual-loc-label"
              type="text"
              placeholder="Bengaluru, India"
              value={manualLocation}
              onChange={(e) => setManualLocation(e.target.value)}
              className="w-full"
            />
          </FormField>

          <FormField id="manual-tz" label="Timezone">
            <Dropdown
              inputId="manual-tz"
              value={manualTz}
              options={COMMON_TIMEZONES}
              optionLabel="label"
              optionValue="value"
              filter
              onChange={(e) => setManualTz(e.value)}
              className="w-full"
            />
          </FormField>

          <FormField
            id="manual-dt"
            label="Custom Date & Time (Leave blank for live clock)"
          >
            <input
              id="manual-dt"
              type="datetime-local"
              value={manualDateTime}
              onChange={(e) => setManualDateTime(e.target.value)}
              className={INPUT_BASE_CLASS}
            />
          </FormField>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button
              type="button"
              label="Use Auto Location"
              severity="secondary"
              outlined
              onClick={handleUseAutomatic}
            />
            <Button
              type="button"
              label="Cancel"
              severity="secondary"
              text
              onClick={() => setDialogVisible(false)}
            />
            <Button type="submit" label="Apply Settings" icon="pi pi-check" />
          </div>
        </form>
      </Dialog>
    </div>
  );
}
