import { connectToDatabase } from "@/lib/mongodb";
import Holiday from "@/models/Holiday";
import LeaveLedger from "@/models/LeaveLedger";
import LeaveRequest from "@/models/LeaveRequest";
import LeaveType from "@/models/LeaveType";
import User from "@/models/User";

export const WORK_LOCATIONS = [
  "Telangana",
  "Maharashtra",
  "Karnataka",
  "Delhi",
  "Remote",
];

export function isHolidayApplicableToLocation(holiday, userLocation = "Telangana") {
  const applicable =
    Array.isArray(holiday.applicableLocations) &&
    holiday.applicableLocations.length > 0
      ? holiday.applicableLocations
      : [holiday.region || "ALL"];
  const excluded = Array.isArray(holiday.excludedLocations)
    ? holiday.excludedLocations
    : [];

  if (excluded.includes(userLocation)) {
    return false;
  }
  return applicable.includes("ALL") || applicable.includes(userLocation);
}

export async function computeUserLeaveBalances(userId) {
  await connectToDatabase();
  const [leaveTypes, ledgerRows] = await Promise.all([
    LeaveType.find({ active: true }).sort({ createdAt: 1 }),
    LeaveLedger.find({ userId }),
  ]);

  const byCode = new Map();
  for (const row of ledgerRows) {
    const code = String(row.leaveTypeCode || "").toUpperCase();
    if (!byCode.has(code)) {
      byCode.set(code, {
        accrued: 0,
        carriedForward: 0,
        adjustments: 0,
        lapsed: 0,
        used: 0,
        locked: 0,
        unlocked: 0,
      });
    }
    const bucket = byCode.get(code);
    const days = Number(row.days) || 0;
    switch (row.txnType) {
      case "ACCRUAL":
        bucket.accrued += days;
        break;
      case "CF":
        bucket.carriedForward += days;
        break;
      case "ADJ":
        bucket.adjustments += days;
        break;
      case "LAPSE":
        bucket.lapsed += days;
        break;
      case "DEBIT":
        bucket.used += days;
        break;
      case "LOCK":
        bucket.locked += days;
        break;
      case "UNLOCK":
        bucket.unlocked += days;
        break;
      default:
        break;
    }
  }

  return leaveTypes.map((lt) => {
    const code = lt.code.toUpperCase();
    const b = byCode.get(code) || {
      accrued: 0,
      carriedForward: 0,
      adjustments: 0,
      lapsed: 0,
      used: 0,
      locked: 0,
      unlocked: 0,
    };
    const pending = Math.max(0, b.locked - b.unlocked);
    const available =
      b.accrued + b.carriedForward + b.adjustments - b.lapsed - b.used - pending;

    return {
      id: String(lt._id),
      code,
      leaveType: lt.name,
      name: lt.name,
      unit: lt.unit,
      isPaid: lt.isPaid,
      total: lt.annualQuota,
      accrued: b.accrued,
      carriedForward: b.carriedForward,
      adjustments: b.adjustments,
      used: b.used,
      pending,
      available: Number(available.toFixed(2)),
      negativeAllowed: lt.negativeAllowed,
      sandwichRule: lt.sandwichRule,
      requiresAttachmentAfterDays: lt.requiresAttachmentAfterDays,
    };
  });
}

function parseIsoUtc(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ""))) return null;
  const dt = new Date(`${dateStr}T00:00:00.000Z`);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

export async function previewLeaveCalculation({
  userId,
  leaveTypeCode,
  startDate,
  endDate,
  startSession = "Full Day",
  endSession = "Full Day",
}) {
  await connectToDatabase();
  const errors = [];

  const user = await User.findById(userId);
  if (!user) {
    return {
      workingDays: 0,
      skippedHolidays: [],
      skippedWeekends: 0,
      availableBalance: 0,
      valid: false,
      errors: ["User not found."],
    };
  }

  const codeUpper = String(leaveTypeCode || "").trim().toUpperCase();
  const leaveType = await LeaveType.findOne({
    active: true,
    $or: [{ code: codeUpper }, { name: leaveTypeCode }],
  });

  if (!leaveType) {
    errors.push("Selected leave type policy is invalid or inactive.");
  }

  const startDt = parseIsoUtc(startDate);
  const endDt = parseIsoUtc(endDate);
  if (!startDt || !endDt) {
    errors.push("Valid start and end dates (YYYY-MM-DD) are required.");
  } else if (endDt < startDt) {
    errors.push("End date cannot be earlier than start date.");
  }

  const balances = await computeUserLeaveBalances(user._id);
  const matchedBalance = leaveType
    ? balances.find((b) => b.code === leaveType.code)
    : null;
  const availableBalance = matchedBalance ? matchedBalance.available : 0;

  let workingDays = 0;
  const skippedHolidays = [];
  let skippedWeekends = 0;

  if (startDt && endDt && endDt >= startDt && leaveType) {
    const allHolidays = await Holiday.find({});
    const userLocation = user.location || "Telangana";
    const regionalHolidayMap = new Map();
    for (const hol of allHolidays) {
      if (isHolidayApplicableToLocation(hol, userLocation)) {
        regionalHolidayMap.set(hol.date, hol.name);
      }
    }

    const cursor = new Date(startDt);
    let countedDays = 0;
    while (cursor <= endDt) {
      const iso = cursor.toISOString().slice(0, 10);
      const dayOfWeek = cursor.getUTCDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const holidayName = regionalHolidayMap.get(iso);

      if (!leaveType.sandwichRule && isWeekend) {
        skippedWeekends += 1;
      } else if (!leaveType.sandwichRule && holidayName) {
        skippedHolidays.push({ date: iso, name: holidayName });
      } else {
        countedDays += 1;
      }
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    workingDays = countedDays;
    if (countedDays > 0) {
      if (startSession !== "Full Day") {
        workingDays -= 0.5;
      }
      if (endDate !== startDate && endSession !== "Full Day") {
        workingDays -= 0.5;
      }
      workingDays = Math.max(0.5, workingDays);
    }

    if (workingDays <= 0) {
      errors.push("Selected range contains zero working days (only weekends/holidays).");
    }

    const overlap = await LeaveRequest.findOne({
      userId: user._id,
      status: { $in: ["Pending", "Approved"] },
      startDate: { $lte: endDate },
      endDate: { $gte: startDate },
    });
    if (overlap) {
      errors.push(
        `Overlaps with an existing ${overlap.status.toLowerCase()} ${overlap.leaveType} request (${overlap.startDate} to ${overlap.endDate}).`
      );
    }

    if (
      !leaveType.negativeAllowed &&
      leaveType.isPaid &&
      workingDays > availableBalance
    ) {
      errors.push(
        `Insufficient ${leaveType.name} balance: requested ${workingDays} day(s), available ${availableBalance} day(s).`
      );
    }
  }

  return {
    workingDays,
    skippedHolidays,
    skippedWeekends,
    availableBalance,
    userLocation: user.location || "Telangana",
    sandwichRule: Boolean(leaveType?.sandwichRule),
    valid: errors.length === 0,
    errors,
    leaveType: leaveType ? leaveType.toJSON() : null,
  };
}
