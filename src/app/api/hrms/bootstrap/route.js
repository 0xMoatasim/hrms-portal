import { NextResponse } from "next/server";
import { requireAuth, sanitizeUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seedData";
import Appraisal from "@/models/Appraisal";
import AttendanceRecord from "@/models/AttendanceRecord";
import Course from "@/models/Course";
import CourseProgress from "@/models/CourseProgress";
import EnpsResponse from "@/models/EnpsResponse";
import ExpenseClaim from "@/models/ExpenseClaim";
import Feedback from "@/models/Feedback";
import Holiday from "@/models/Holiday";
import KpiGoal from "@/models/KpiGoal";
import Kudos from "@/models/Kudos";
import LeaveRequest from "@/models/LeaveRequest";
import Payslip from "@/models/Payslip";
import Poll from "@/models/Poll";
import RegularizationRequest from "@/models/RegularizationRequest";
import ShiftSchedule from "@/models/ShiftSchedule";
import SupportTicket from "@/models/SupportTicket";
import TaxDeclaration from "@/models/TaxDeclaration";
import TravelRequest from "@/models/TravelRequest";
import User from "@/models/User";

const BASE_LEAVE_QUOTAS = [
  { id: "lb-1", leaveType: "Annual Leave", total: 18, unit: "days" },
  { id: "lb-2", leaveType: "Sick Leave", total: 10, unit: "days" },
  { id: "lb-3", leaveType: "Casual Leave", total: 6, unit: "days" },
  { id: "lb-4", leaveType: "Comp-Off", total: 3, unit: "days" },
  { id: "lb-5", leaveType: "WFH", total: 24, unit: "days" },
];

export async function GET(request) {
  try {
    await ensureSeeded();
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const currentUser = auth.user;
    const isAdmin = currentUser.role === "admin";
    const ownFilter = isAdmin ? {} : { userId: currentUser._id };

    const [
      allUsers,
      leaveRequests,
      holidays,
      shiftSchedules,
      attendanceLogs,
      regularizations,
      payslips,
      taxDoc,
      travelRequisitions,
      expenseClaims,
      kpis,
      feedback,
      appraisals,
      courses,
      progressDocs,
      recognitions,
      polls,
      enpsResponses,
      tickets,
    ] = await Promise.all([
      User.find({}).sort({ createdAt: -1 }),
      LeaveRequest.find(ownFilter).sort({ createdAt: -1 }),
      Holiday.find({}).sort({ date: 1 }),
      ShiftSchedule.find({}),
      AttendanceRecord.find(ownFilter).sort({ createdAt: -1 }),
      RegularizationRequest.find(ownFilter).sort({ createdAt: -1 }),
      Payslip.find(ownFilter).sort({ createdAt: -1 }),
      TaxDeclaration.findOne({ userId: currentUser._id }),
      TravelRequest.find(ownFilter).sort({ createdAt: -1 }),
      ExpenseClaim.find(ownFilter).sort({ createdAt: -1 }),
      KpiGoal.find(isAdmin ? {} : { $or: [{ userId: currentUser._id }, { assignedToName: "All Employees" }] }).sort({ createdAt: -1 }),
      Feedback.find({}).sort({ createdAt: -1 }),
      Appraisal.find(ownFilter).sort({ createdAt: -1 }),
      Course.find({}).sort({ createdAt: 1 }),
      CourseProgress.find({ userId: currentUser._id }),
      Kudos.find({}).sort({ createdAt: -1 }),
      Poll.find({}).sort({ createdAt: -1 }),
      EnpsResponse.find({}).sort({ createdAt: -1 }),
      SupportTicket.find(ownFilter).sort({ createdAt: -1 }),
    ]);

    const userOwnLeaves = leaveRequests.filter(
      (r) => String(r.userId) === String(currentUser._id)
    );

    const leaveBalances = BASE_LEAVE_QUOTAS.map((quota) => {
      const used = userOwnLeaves
        .filter((r) => r.leaveType === quota.leaveType && r.status === "Approved")
        .reduce((sum, r) => sum + (r.days || 0), 0);
      const pending = userOwnLeaves
        .filter((r) => r.leaveType === quota.leaveType && r.status === "Pending")
        .reduce((sum, r) => sum + (r.days || 0), 0);
      return { ...quota, used, pending };
    });

    const progressMap = new Map(
      progressDocs.map((p) => [String(p.courseId), p])
    );

    const mergedCourses = courses.map((course) => {
      const prog = progressMap.get(String(course._id));
      return {
        id: String(course._id),
        title: course.title,
        category: course.category,
        durationHours: course.durationHours,
        mandatory: course.mandatory,
        dueDate: course.dueDate,
        progressPercent: prog ? prog.progressPercent : 0,
        status: prog ? prog.status : "Not Started",
      };
    });

    const certifications = progressDocs
      .filter((p) => p.status === "Completed" && p.credentialId)
      .map((p) => {
        const course = courses.find((c) => String(c._id) === String(p.courseId));
        return {
          id: String(p._id),
          title: `${course ? course.title : "Course"} Certified`,
          issuer: "HRMS Compliance Academy",
          credentialId: p.credentialId,
          issuedDate: p.issuedDate || new Date().toISOString().slice(0, 10),
        };
      });

    const formattedPolls = polls.map((poll) => ({
      id: String(poll._id),
      question: poll.question,
      closesOn: poll.closesOn,
      closed: Boolean(poll.closed),
      hasVoted: Array.isArray(poll.voters)
        ? poll.voters.includes(String(currentUser._id))
        : false,
      options: (poll.options || []).map((opt) => ({
        id: String(opt._id),
        label: opt.label,
        votes: opt.votes,
      })),
    }));

    const directoryUsers = allUsers.map((u) => {
      const sanitized = sanitizeUser(u);
      if (!isAdmin && String(u._id) !== String(currentUser._id)) {
        sanitized.bankDetails = { bankName: "", accountHolderName: "", accountNumber: "", ifscCode: "" };
        sanitized.annualSalary = 0;
      }
      return sanitized;
    });

    const year = new Date().getUTCFullYear();
    const fallbackTax = {
      fiscalYear: `FY ${year}–${String(year + 1).slice(-2)}`,
      regime: "New Regime",
      annualGross: currentUser.annualSalary || 900000,
      standardDeduction: 75000,
      totalExemptions: 75000,
      taxableIncome: Math.max(0, (currentUser.annualSalary || 900000) - 75000),
      estimatedAnnualTax: 32500,
      taxPaidYtd: 0,
      remainingTax: 32500,
      lines: [],
    };

    const annualGross = taxDoc?.annualGross ?? currentUser.annualSalary ?? 900000;
    const annualStatements = [
      {
        id: `ann-${year}`,
        fiscalYear: `FY ${year - 1}–${String(year).slice(-2)}`,
        totalEarnings: annualGross,
        totalBonus: 60000,
        totalExemptions: taxDoc?.totalExemptions ?? 75000,
        totalTaxDeducted: taxDoc?.taxPaidYtd ?? 55000,
        netDisbursed: Math.max(0, annualGross - (taxDoc?.taxPaidYtd ?? 55000)),
        employerPfContribution: 43200,
        formCode: `FORM-16 / ANNUAL-STMT-${year}`,
      },
    ];

    return NextResponse.json({
      ok: true,
      currentUser: sanitizeUser(currentUser),
      users: directoryUsers,
      workspace: {
        leaveBalances,
        leaveRequests: leaveRequests.map((x) => x.toJSON()),
        holidays: holidays.map((x) => x.toJSON()),
        geoFence: {
          officeName: "HQ Tech Park Campus",
          latitude: 12.9716,
          longitude: 77.5946,
          radiusMeters: 250,
        },
        shiftSchedules: shiftSchedules.map((x) => x.toJSON()),
        attendanceLogs: attendanceLogs.map((x) => x.toJSON()),
        regularizations: regularizations.map((x) => x.toJSON()),
        payslips: payslips.map((x) => x.toJSON()),
        taxComputation: taxDoc ? taxDoc.toJSON() : fallbackTax,
        annualStatements,
        travelRequisitions: travelRequisitions.map((x) => x.toJSON()),
        expenseClaims: expenseClaims.map((x) => x.toJSON()),
        kpis: kpis.map((x) => x.toJSON()),
        feedback: feedback.map((x) => x.toJSON()),
        appraisals: appraisals.map((x) => x.toJSON()),
        courses: mergedCourses,
        certifications,
        recognitions: recognitions.map((x) => x.toJSON()),
        badges: [
          { id: "bdg-1", name: "Customer Champion", icon: "pi-star-fill", points: 150, description: "Delivers exceptional user/client outcomes" },
          { id: "bdg-2", name: "Team Catalyst", icon: "pi-users", points: 100, description: "Unblocks teammates and shares knowledge" },
          { id: "bdg-3", name: "Innovation Spark", icon: "pi-bolt", points: 200, description: "Automates workflows or introduces smart improvements" },
          { id: "bdg-4", name: "Compliance Pro", icon: "pi-verified", points: 75, description: "Completes all mandatory training ahead of deadline" },
        ],
        surveys: formattedPolls,
        enpsResponses: enpsResponses.map((x) => x.toJSON()),
        tickets: tickets.map((x) => x.toJSON()),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to load HRMS data." },
      { status: 500 }
    );
  }
}
