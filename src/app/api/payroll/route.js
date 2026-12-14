import { NextResponse } from "next/server";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import Payslip from "@/models/Payslip";
import TaxDeclaration from "@/models/TaxDeclaration";
import User from "@/models/User";

export async function PATCH(request) {
  try {
    const body = await request.json();
    const action = body?.action;

    if (action === "toggleRegime") {
      const auth = await requireAuth(request);
      if (auth.errorResponse) return auth.errorResponse;

      await connectToDatabase();
      let tax = await TaxDeclaration.findOne({ userId: auth.user._id });
      const year = new Date().getUTCFullYear();
      if (!tax) {
        tax = await TaxDeclaration.create({
          userId: auth.user._id,
          fiscalYear: `FY ${year}–${String(year + 1).slice(-2)}`,
          regime: "New Regime",
          annualGross: auth.user.annualSalary || 900000,
          standardDeduction: 75000,
          totalExemptions: 75000,
          taxableIncome: Math.max(0, (auth.user.annualSalary || 900000) - 75000),
          estimatedAnnualTax: 32500,
          taxPaidYtd: 0,
          remainingTax: 32500,
          lines: [],
        });
      }

      const nextRegime = tax.regime === "New Regime" ? "Old Regime" : "New Regime";
      const exemptions = nextRegime === "Old Regime" ? 280000 : 75000;
      const taxableIncome = Math.max(0, tax.annualGross - tax.standardDeduction - exemptions);
      const estimatedAnnualTax = Math.round(taxableIncome * 0.12);

      tax.regime = nextRegime;
      tax.totalExemptions = exemptions;
      tax.taxableIncome = taxableIncome;
      tax.estimatedAnnualTax = estimatedAnnualTax;
      tax.remainingTax = Math.max(0, estimatedAnnualTax - (tax.taxPaidYtd || 0));
      await tax.save();

      return NextResponse.json({ ok: true, taxComputation: tax.toJSON() });
    }

    if (action === "markPaid") {
      const auth = await requireAdmin(request);
      if (auth.errorResponse) return auth.errorResponse;

      await connectToDatabase();
      const slip = await Payslip.findByIdAndUpdate(
        body?.payslipId,
        { status: "Paid" },
        { new: true }
      );
      if (!slip) {
        return NextResponse.json({ ok: false, error: "Payslip not found." }, { status: 404 });
      }
      return NextResponse.json({ ok: true, payslip: slip.toJSON() });
    }

    if (action === "updateSalary") {
      const auth = await requireAdmin(request);
      if (auth.errorResponse) return auth.errorResponse;

      const annualSalary = Number(body?.annualSalary);
      if (!body?.userId || Number.isNaN(annualSalary) || annualSalary <= 0) {
        return NextResponse.json({ ok: false, error: "Valid user and salary required." }, { status: 400 });
      }

      await connectToDatabase();
      const user = await User.findByIdAndUpdate(
        body.userId,
        { annualSalary },
        { new: true }
      );
      if (!user) {
        return NextResponse.json({ ok: false, error: "Employee not found." }, { status: 404 });
      }

      const monthlyGross = Math.round(annualSalary / 12);
      const basic = Math.round(monthlyGross * 0.55);
      const hra = Math.round(monthlyGross * 0.25);
      const special = Math.max(0, monthlyGross - basic - hra);
      const deductions = 5400;
      const taxWithheld = Math.round((monthlyGross * 0.12));

      const monthLabel = new Intl.DateTimeFormat("en-US", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date());

      await Payslip.create({
        userId: user._id,
        employeeName: user.fullName,
        employeeEmail: user.email,
        month: monthLabel,
        grossPay: monthlyGross,
        deductions,
        taxWithheld,
        netPay: Math.max(0, monthlyGross - deductions - taxWithheld),
        status: "Pending",
        earnings: [
          { label: "Basic Salary", amount: basic },
          { label: "House Rent Allowance", amount: hra },
          { label: "Special Allowance", amount: special },
        ],
        deductionItems: [
          { label: "Provident Fund (EPF)", amount: 3600 },
          { label: "Health Insurance & Prof. Tax", amount: 1800 },
        ],
      });

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, error: "Unsupported payroll action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Payroll update failed." },
      { status: 500 }
    );
  }
}
