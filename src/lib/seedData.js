import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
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
import LeaveLedger from "@/models/LeaveLedger";
import LeaveRequest from "@/models/LeaveRequest";
import LeaveType from "@/models/LeaveType";
import Payslip from "@/models/Payslip";
import Poll from "@/models/Poll";
import RegularizationRequest from "@/models/RegularizationRequest";
import ShiftSchedule from "@/models/ShiftSchedule";
import SupportTicket from "@/models/SupportTicket";
import TaxDeclaration from "@/models/TaxDeclaration";
import TravelRequest from "@/models/TravelRequest";
import User from "@/models/User";

function offsetDate(daysOffset) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

function monthLabel(monthsOffset) {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() + monthsOffset);
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

let seedPromise = null;

export async function ensureLeaveConfigSeeded() {
  await connectToDatabase();
  const year = new Date().getUTCFullYear();
  const todayIso = new Date().toISOString().slice(0, 10);

  const leaveTypeCount = await LeaveType.countDocuments();
  if (leaveTypeCount === 0) {
    await LeaveType.insertMany([
      {
        code: "CL",
        name: "Casual Leave",
        isPaid: true,
        unit: "Full Day",
        annualQuota: 12,
        accrualType: "Upfront",
        carryForwardMax: 0,
        maxBalanceCap: 12,
        negativeAllowed: false,
        sandwichRule: false,
        requiresAttachmentAfterDays: 0,
        active: true,
      },
      {
        code: "SL",
        name: "Sick Leave",
        isPaid: true,
        unit: "Full Day",
        annualQuota: 10,
        accrualType: "Upfront",
        carryForwardMax: 5,
        maxBalanceCap: 15,
        negativeAllowed: false,
        sandwichRule: false,
        requiresAttachmentAfterDays: 2,
        active: true,
      },
      {
        code: "EL",
        name: "Earned Leave",
        isPaid: true,
        unit: "Full Day",
        annualQuota: 18,
        accrualType: "Monthly",
        carryForwardMax: 15,
        maxBalanceCap: 30,
        negativeAllowed: false,
        sandwichRule: true,
        requiresAttachmentAfterDays: 0,
        active: true,
      },
      {
        code: "CO",
        name: "Comp-Off",
        isPaid: true,
        unit: "Full Day",
        annualQuota: 5,
        accrualType: "Upfront",
        carryForwardMax: 0,
        maxBalanceCap: 10,
        negativeAllowed: false,
        sandwichRule: false,
        requiresAttachmentAfterDays: 0,
        active: true,
      },
      {
        code: "LOP",
        name: "Loss of Pay",
        isPaid: false,
        unit: "Full Day",
        annualQuota: 0,
        accrualType: "Upfront",
        carryForwardMax: 0,
        maxBalanceCap: 0,
        negativeAllowed: true,
        sandwichRule: false,
        requiresAttachmentAfterDays: 0,
        active: true,
      },
    ]);
  }

  const regionalSamples = [
    {
      name: "Telangana Formation Day",
      date: `${year}-06-02`,
      type: "Public",
      region: "Telangana",
      applicableLocations: ["Telangana"],
      excludedLocations: [],
    },
    {
      name: "Maharashtra Formation Day",
      date: `${year}-05-01`,
      type: "Public",
      region: "Maharashtra",
      applicableLocations: ["Telangana", "Maharashtra"],
      excludedLocations: [],
    },
  ];

  for (const sample of regionalSamples) {
    const exists = await Holiday.findOne({ name: sample.name });
    if (!exists) {
      await Holiday.create(sample);
    }
  }

  const activeTypes = await LeaveType.find({ active: true });
  const users = await User.find({});
  for (const user of users) {
    const existingLedger = await LeaveLedger.countDocuments({ userId: user._id });
    if (existingLedger === 0) {
      const accrualRows = activeTypes
        .filter((lt) => lt.annualQuota > 0)
        .map((lt) => ({
          userId: user._id,
          leaveTypeCode: lt.code,
          txnType: "ACCRUAL",
          days: lt.annualQuota,
          effectiveDate: todayIso,
          note: `Initial ${year} ${lt.accrualType.toLowerCase()} accrual`,
        }));
      if (accrualRows.length > 0) {
        await LeaveLedger.insertMany(accrualRows);
      }
    }
  }
}

export async function ensureSeeded(force = false) {
  await connectToDatabase();

  if (!force) {
    const existingCount = await User.countDocuments();
    if (existingCount > 0) {
      await ensureLeaveConfigSeeded();
      return { seeded: false, reason: "Database already contains users." };
    }
  }

  if (seedPromise) {
    return seedPromise;
  }

  seedPromise = (async () => {
    const existingCount = await User.countDocuments();
    if (existingCount > 0) {
      await ensureLeaveConfigSeeded();
      return { seeded: false, reason: "Database already contains users." };
    }

    const year = new Date().getUTCFullYear();
    const nextYearShort = String(year + 1).slice(-2);

    const [adminHash, empHash] = await Promise.all([
      bcrypt.hash("Admin@1234", 10),
      bcrypt.hash("Employee@1234", 10),
    ]);

    const adminUser = await User.create({
      fullName: "Arjun Mehta",
      email: "admin@hrms.com",
      passwordHash: adminHash,
      role: "admin",
      status: "ACTIVE",
      emailVerified: true,
      employeeId: "EMP-001",
      dob: "1990-04-15",
      address: "HQ Tech Park, Hyderabad",
      location: "Telangana",
      phone: { countryCode: "+91", number: "9876543210" },
      emergencyContact: { countryCode: "+91", number: "9876543211" },
      dependents: [
        {
          name: "Kavya Mehta",
          relationship: "Spouse",
          age: "33",
          countryCode: "+91",
          contactNumber: "9811112222",
        },
        {
          name: "Rohan Mehta",
          relationship: "Child",
          age: "6",
          countryCode: "+91",
          contactNumber: "9811113333",
        },
      ],
      bankDetails: {
        bankName: "HDFC Bank",
        accountHolderName: "Arjun Mehta",
        accountNumber: "50100456781234",
        ifscCode: "HDFC0001234",
      },
      department: "Human Resources",
      jobTitle: "HR Administrator",
      employmentType: "Full-time",
      workMode: "Hybrid",
      startDate: `${year}-01-10`,
      annualSalary: 2400000,
    });

    const empUser = await User.create({
      fullName: "Priya Nair",
      email: "employee@hrms.com",
      passwordHash: empHash,
      role: "employee",
      status: "ACTIVE",
      emailVerified: true,
      employeeId: "EMP-002",
      dob: "1995-08-22",
      address: "Indiranagar, Bengaluru",
      location: "Telangana",
      phone: { countryCode: "+91", number: "9876501234" },
      emergencyContact: { countryCode: "+91", number: "9876509999" },
      dependents: [
        {
          name: "Suresh Nair",
          relationship: "Father",
          age: "61",
          countryCode: "+91",
          contactNumber: "9845001122",
        },
        {
          name: "Lakshmi Nair",
          relationship: "Mother",
          age: "57",
          countryCode: "+91",
          contactNumber: "9845003344",
        },
      ],
      bankDetails: {
        bankName: "ICICI Bank",
        accountHolderName: "Priya Nair",
        accountNumber: "004501552288",
        ifscCode: "ICIC0000045",
      },
      department: "Engineering",
      jobTitle: "Software Engineer",
      employmentType: "Full-time",
      workMode: "Hybrid",
      startDate: `${year}-02-01`,
      annualSalary: 1200000,
    });

    await Holiday.insertMany([
      { name: "New Year's Day", date: `${year}-01-01`, type: "Public", region: "India" },
      { name: "Republic / National Day", date: `${year}-01-26`, type: "Public", region: "India" },
      { name: "International Workers' Day", date: `${year}-05-01`, type: "Public", region: "India" },
      { name: "Independence Day", date: `${year}-08-15`, type: "Public", region: "India" },
      { name: "Gandhi Jayanti", date: `${year}-10-02`, type: "Optional", region: "India" },
      { name: "Christmas Day", date: `${year}-12-25`, type: "Public", region: "India" },
    ]);

    await ShiftSchedule.insertMany([
      { day: "Monday", shiftName: "General Shift", startTime: "09:30", endTime: "18:30", mode: "On-site", location: "HQ Tech Park" },
      { day: "Tuesday", shiftName: "General Shift", startTime: "09:30", endTime: "18:30", mode: "On-site", location: "HQ Tech Park" },
      { day: "Wednesday", shiftName: "General Shift", startTime: "09:30", endTime: "18:30", mode: "Hybrid", location: "Remote / HQ" },
      { day: "Thursday", shiftName: "General Shift", startTime: "09:30", endTime: "18:30", mode: "On-site", location: "HQ Tech Park" },
      { day: "Friday", shiftName: "Flex Friday", startTime: "09:00", endTime: "17:30", mode: "Remote", location: "Work From Home" },
    ]);

    await LeaveRequest.insertMany([
      {
        userId: empUser._id,
        employeeName: empUser.fullName,
        employeeEmail: empUser.email,
        leaveType: "Annual Leave",
        startDate: offsetDate(5),
        endDate: offsetDate(6),
        days: 2,
        reason: "Family travel planned ahead",
        approver: "Arjun Mehta (HR Admin)",
        status: "Pending",
      },
      {
        userId: empUser._id,
        employeeName: empUser.fullName,
        employeeEmail: empUser.email,
        leaveType: "WFH",
        startDate: offsetDate(-4),
        endDate: offsetDate(-4),
        days: 1,
        reason: "Home fiber installation",
        approver: "Arjun Mehta (HR Admin)",
        status: "Approved",
      },
    ]);

    await AttendanceRecord.insertMany([
      {
        userId: empUser._id,
        employeeName: empUser.fullName,
        employeeEmail: empUser.email,
        date: offsetDate(-1),
        checkInTime: "09:28",
        checkOutTime: "18:35",
        latitude: 12.9718,
        longitude: 77.5947,
        distanceMeters: 25,
        withinGeoFence: true,
        status: "Present",
        notes: "Geo-tagged inside HQ Tech Park",
      },
    ]);

    await RegularizationRequest.insertMany([
      {
        userId: empUser._id,
        employeeName: empUser.fullName,
        employeeEmail: empUser.email,
        date: offsetDate(-3),
        requestedIn: "09:30",
        requestedOut: "18:30",
        reason: "Biometric turnstile maintenance at South Gate",
        status: "Pending",
      },
    ]);

    await Payslip.insertMany([
      {
        userId: empUser._id,
        employeeName: empUser.fullName,
        employeeEmail: empUser.email,
        month: monthLabel(-1),
        grossPay: 100000,
        deductions: 5400,
        taxWithheld: 11200,
        netPay: 83400,
        status: "Paid",
        earnings: [
          { label: "Basic Salary", amount: 55000 },
          { label: "House Rent Allowance", amount: 25000 },
          { label: "Special Allowance", amount: 20000 },
        ],
        deductionItems: [
          { label: "Provident Fund (EPF)", amount: 3600 },
          { label: "Health Insurance & Prof. Tax", amount: 1800 },
        ],
      },
      {
        userId: adminUser._id,
        employeeName: adminUser.fullName,
        employeeEmail: adminUser.email,
        month: monthLabel(-1),
        grossPay: 200000,
        deductions: 9000,
        taxWithheld: 34000,
        netPay: 157000,
        status: "Paid",
        earnings: [
          { label: "Basic Salary", amount: 110000 },
          { label: "House Rent Allowance", amount: 50000 },
          { label: "Leadership Allowance", amount: 40000 },
        ],
        deductionItems: [
          { label: "Provident Fund (EPF)", amount: 7200 },
          { label: "Health Insurance & Prof. Tax", amount: 1800 },
        ],
      },
    ]);

    await TaxDeclaration.insertMany([
      {
        userId: empUser._id,
        fiscalYear: `FY ${year}–${nextYearShort}`,
        regime: "New Regime",
        annualGross: 1200000,
        standardDeduction: 75000,
        totalExemptions: 75000,
        taxableIncome: 1125000,
        estimatedAnnualTax: 82500,
        taxPaidYtd: 55000,
        remainingTax: 27500,
        lines: [
          { section: "Std Deduction", description: "Salaried Standard Deduction", declaredAmount: 75000, eligibleCap: 75000, approvedAmount: 75000 },
          { section: "Sec 80C", description: "EPF & ELSS Mutual Funds", declaredAmount: 150000, eligibleCap: 150000, approvedAmount: 150000 },
          { section: "Sec 80D", description: "Family & Parents Medical Insurance", declaredAmount: 35000, eligibleCap: 50000, approvedAmount: 35000 },
          { section: "HRA", description: "House Rent Allowance Exemption", declaredAmount: 120000, eligibleCap: 180000, approvedAmount: 120000 },
        ],
      },
      {
        userId: adminUser._id,
        fiscalYear: `FY ${year}–${nextYearShort}`,
        regime: "Old Regime",
        annualGross: 2400000,
        standardDeduction: 50000,
        totalExemptions: 385000,
        taxableIncome: 1965000,
        estimatedAnnualTax: 402000,
        taxPaidYtd: 280000,
        remainingTax: 122000,
        lines: [
          { section: "Std Deduction", description: "Salaried Standard Deduction", declaredAmount: 50000, eligibleCap: 50000, approvedAmount: 50000 },
          { section: "Sec 80C", description: "EPF, PPF & Term Insurance", declaredAmount: 150000, eligibleCap: 150000, approvedAmount: 150000 },
          { section: "Sec 80D", description: "Medical Insurance Premium", declaredAmount: 35000, eligibleCap: 50000, approvedAmount: 35000 },
          { section: "HRA", description: "House Rent Allowance", declaredAmount: 200000, eligibleCap: 250000, approvedAmount: 200000 },
        ],
      },
    ]);

    await TravelRequest.create({
      userId: empUser._id,
      employeeName: empUser.fullName,
      purpose: "Customer Architecture Workshop",
      destination: "Mumbai, India",
      departureDate: offsetDate(8),
      returnDate: offsetDate(10),
      transportMode: "Flight",
      estimatedCost: 540,
      status: "Pending",
    });

    await ExpenseClaim.create({
      userId: empUser._id,
      employeeName: empUser.fullName,
      title: "Team Lunch with Client Architects",
      category: "Meals",
      amount: 64,
      expenseDate: offsetDate(-2),
      merchant: "Bistro Central",
      receiptName: "bistro-receipt.pdf",
      policyCheck: { passed: true, warnings: [], limitUsd: 75 },
      status: "Pending",
    });

    await KpiGoal.insertMany([
      {
        userId: empUser._id,
        assignedToName: empUser.fullName,
        title: "Deliver HRMS Employee Portal Phase 2",
        category: "Delivery",
        metricTarget: "100% module rollout with MongoDB Atlas APIs",
        weightPercent: 40,
        progressPercent: 75,
        dueDate: `${year}-12-31`,
        status: "On Track",
      },
      {
        userId: empUser._id,
        assignedToName: empUser.fullName,
        title: "Reduce Support Ticket Resolution SLA",
        category: "Quality",
        metricTarget: "< 4 hours average first response",
        weightPercent: 30,
        progressPercent: 85,
        dueDate: `${year}-12-31`,
        status: "On Track",
      },
    ]);

    await Feedback.create({
      userId: empUser._id,
      fromName: adminUser.fullName,
      toName: empUser.fullName,
      kind: "Praise",
      message: "Great ownership on onboarding UX and OTP validation flow.",
    });

    await Appraisal.insertMany([
      {
        userId: empUser._id,
        cycle: "Mid-Year",
        reviewerName: adminUser.fullName,
        reviewerType: "Manager",
        rating: 5,
        summary: "Consistently meets delivery milestones and supports teammates.",
        status: "Submitted",
      },
      {
        userId: empUser._id,
        cycle: "Annual",
        reviewerName: empUser.fullName,
        reviewerType: "Self",
        rating: 4,
        summary: "Completed core HRMS features and compliance training.",
        status: "Pending",
      },
    ]);

    const courses = await Course.insertMany([
      {
        title: "POSH & Workplace Respect Compliance",
        category: "Compliance",
        durationHours: 1.5,
        mandatory: true,
        dueDate: offsetDate(15),
      },
      {
        title: "Information Security & Data Privacy (GDPR/SOC2)",
        category: "Compliance",
        durationHours: 2,
        mandatory: true,
        dueDate: offsetDate(20),
      },
      {
        title: "MongoDB Atlas & Mongoose Performance",
        category: "Engineering",
        durationHours: 3.5,
        mandatory: false,
        dueDate: null,
      },
    ]);

    await CourseProgress.create({
      userId: empUser._id,
      courseId: courses[0]._id,
      progressPercent: 100,
      status: "Completed",
      credentialId: `CERT-${year}-8841`,
      issuedDate: offsetDate(-10),
    });

    await Kudos.create({
      userId: empUser._id,
      fromName: adminUser.fullName,
      toName: empUser.fullName,
      badge: "Customer Champion",
      points: 150,
      message: "Stepped in during release night to resolve onboarding edge cases cleanly!",
    });

    await Poll.insertMany([
      {
        question: "Which hybrid work schedule works best for next quarter?",
        closesOn: offsetDate(14),
        options: [
          { label: "3 days in office / 2 days remote", votes: 18 },
          { label: "2 days in office / 3 days remote", votes: 27 },
          { label: "Flexible team-decided cadence", votes: 14 },
        ],
      },
    ]);

    await EnpsResponse.insertMany([
      { userId: adminUser._id, score: 9, comment: "Transparent leadership and modern tooling." },
      { userId: empUser._id, score: 9, comment: "Smooth onboarding and great team autonomy." },
    ]);

    await SupportTicket.create({
      userId: empUser._id,
      employeeName: empUser.fullName,
      ticketNumber: "IT-1042",
      department: "IT",
      subject: "Request VPN & Staging DB Read Access",
      description: "Need VPN certificate and staging cluster access.",
      priority: "High",
      slaHours: 8,
      status: "In Progress",
      comments: [
        {
          author: "IT Service Desk",
          authorRole: "admin",
          body: "Provisioning VPN token now; update coming shortly.",
          createdAt: new Date().toISOString(),
        },
      ],
    });

    await ensureLeaveConfigSeeded();

    return { seeded: true, usersCreated: 2 };
  })();

  try {
    return await seedPromise;
  } finally {
    seedPromise = null;
  }
}
