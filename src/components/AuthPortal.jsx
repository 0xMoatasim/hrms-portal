"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "primereact/button";
import { Card } from "primereact/card";
import { InputText } from "primereact/inputtext";
import { Message } from "primereact/message";
import { TabPanel, TabView } from "primereact/tabview";
import { Toast } from "primereact/toast";
import { FormField } from "@/components/FormField";
import { OtpInput } from "@/components/OtpInput";
import { PasswordInput } from "@/components/PasswordInput";
import { PostSignupOnboarding } from "@/components/PostSignupOnboarding";
import { ThemeToggle } from "@/components/ThemeToggle";
import { apiFetch } from "@/lib/apiClient";
import { EMAIL_REGEX, validatePasswordStrength } from "@/lib/constants";

const INITIAL_SIGNUP = {
  fullName: "",
  email: "",
  password: "",
  confirmPassword: "",
};

const EMPTY_OTP_STATE = {
  otpInput: "",
  cooldownSeconds: 0,
};

export function AuthPortal() {
  const router = useRouter();
  const toastRef = useRef(null);

  const [checkingSession, setCheckingSession] = useState(true);
  const [mode, setMode] = useState("signin");
  const [notice, setNotice] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDemoHelp, setShowDemoHelp] = useState(false);

  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");

  const [signUpStep, setSignUpStep] = useState("details");
  const [signUpData, setSignUpData] = useState(INITIAL_SIGNUP);
  const [signUpErrors, setSignUpErrors] = useState({});
  const [createdUser, setCreatedUser] = useState(null);

  const [forgotStep, setForgotStep] = useState("email");
  const [forgotEmail, setForgotEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [otpState, setOtpState] = useState(EMPTY_OTP_STATE);

  const isPostSignupScreen = mode === "signup" && signUpStep === "complete";

  useEffect(() => {
    let active = true;
    apiFetch("/api/auth/me")
      .then((res) => {
        if (!active) return;
        if (res.user && !isPostSignupScreen) {
          router.replace("/");
        } else {
          setCheckingSession(false);
        }
      })
      .catch(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, [isPostSignupScreen, router]);

  useEffect(() => {
    if (otpState.cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setOtpState((prev) => ({
        ...prev,
        cooldownSeconds: prev.cooldownSeconds > 0 ? prev.cooldownSeconds - 1 : 0,
      }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpState.cooldownSeconds]);

  function showToast(severity, summary, detail) {
    toastRef.current?.show({ severity, summary, detail, life: 5000 });
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setNotice(null);
    setSignUpErrors({});
    setOtpState(EMPTY_OTP_STATE);
    if (nextMode === "signup") {
      setSignUpStep("details");
      setCreatedUser(null);
    }
    if (nextMode === "forgot") {
      setForgotStep("email");
      setNewPassword("");
      setConfirmNewPassword("");
    }
  }

  async function requestOtp(email, purpose, name = "") {
    setIsSubmitting(true);
    setNotice(null);
    try {
      await apiFetch("/api/auth/send-otp", {
        method: "POST",
        body: JSON.stringify({ email, name, purpose }),
      });
      setOtpState({ otpInput: "", cooldownSeconds: 60 });
      showToast("success", "OTP Sent", `Verification code sent to ${email}`);
      return true;
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Unable to send OTP.";
      setNotice({ type: "error", text: errMsg });
      showToast("error", "OTP Delivery Failed", errMsg);
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  async function verifyOtpCode(email, purpose) {
    if (otpState.otpInput.length !== 6) {
      setNotice({
        type: "error",
        text: "Please enter the complete 6-digit OTP sent to your email.",
      });
      return false;
    }

    setIsSubmitting(true);
    setNotice(null);
    try {
      await apiFetch("/api/auth/verify-otp", {
        method: "POST",
        body: JSON.stringify({
          email,
          purpose,
          otp: otpState.otpInput,
        }),
      });
      return true;
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "OTP verification failed.";
      setNotice({ type: "error", text: errMsg });
      showToast("error", "Verification Failed", errMsg);
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSignInSubmit(event) {
    event.preventDefault();
    setNotice(null);

    const email = signInEmail.trim();
    if (!EMAIL_REGEX.test(email) || !signInPassword) {
      setNotice({
        type: "error",
        text: "Enter a valid work email and password.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password: signInPassword }),
      });
      router.push("/");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sign in failed.";
      setNotice({ type: "error", text: msg });
      showToast("error", "Sign In Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  function validateSignUpFields() {
    const errors = {};
    if (signUpData.fullName.trim().length < 2) {
      errors.fullName = "Name must be at least 2 characters.";
    }
    const email = signUpData.email.trim();
    if (!EMAIL_REGEX.test(email)) {
      errors.email = "Enter a valid work email address.";
    }
    const passwordError = validatePasswordStrength(signUpData.password);
    if (passwordError) {
      errors.password = passwordError;
    }
    if (signUpData.confirmPassword !== signUpData.password) {
      errors.confirmPassword = "Passwords do not match.";
    }
    setSignUpErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSignUpSendOtp(event) {
    event.preventDefault();
    if (!validateSignUpFields()) return;

    const sent = await requestOtp(
      signUpData.email.trim(),
      "signup",
      signUpData.fullName.trim()
    );
    if (sent) {
      setSignUpStep("otp");
    }
  }

  async function handleSignUpVerifyOtp(event) {
    event.preventDefault();
    const email = signUpData.email.trim();
    const verified = await verifyOtpCode(email, "signup");
    if (!verified) return;

    setIsSubmitting(true);
    try {
      const payload = await apiFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          fullName: signUpData.fullName.trim(),
          email,
          password: signUpData.password,
        }),
      });
      setCreatedUser(payload.user);
      setOtpState(EMPTY_OTP_STATE);
      setSignUpStep("complete");
      setNotice(null);
      showToast("success", "Account Created", "Your account is now ACTIVE and verified.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Registration failed.";
      setNotice({ type: "error", text: msg });
      showToast("error", "Registration Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSaveOnboardingDetails(data) {
    setIsSubmitting(true);
    try {
      await apiFetch("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({
          fullName: data.fullName,
          employeeId: data.employeeId,
          dob: data.dob,
          address: data.address,
          phone: {
            countryCode: data.phoneCountryCode,
            number: data.phone,
          },
          emergencyContact: {
            countryCode: data.emergencyContactCountryCode,
            number: data.emergencyContactNumber,
          },
          dependents: data.dependencies,
          bankDetails: {
            bankName: data.bankDetails.bankName,
            accountHolderName: data.bankDetails.accountHolderName,
            accountNumber: data.bankDetails.accountNumber,
            ifscCode: data.bankDetails.ifscOrRoutingCode,
          },
        }),
      });
      router.push("/");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unable to save details.";
      setNotice({ type: "error", text: msg });
      showToast("error", "Save Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleForgotSendOtp(event) {
    event.preventDefault();
    setNotice(null);
    const email = forgotEmail.trim();
    if (!EMAIL_REGEX.test(email)) {
      setNotice({ type: "error", text: "Enter a valid work email address." });
      return;
    }
    const sent = await requestOtp(email, "reset-password");
    if (sent) {
      setForgotStep("verify");
    }
  }

  async function handleForgotVerifyAndReset(event) {
    event.preventDefault();
    const email = forgotEmail.trim();
    const passwordError = validatePasswordStrength(newPassword);
    if (passwordError) {
      setNotice({ type: "error", text: passwordError });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setNotice({ type: "error", text: "New passwords do not match." });
      return;
    }

    const verified = await verifyOtpCode(email, "reset-password");
    if (!verified) return;

    setIsSubmitting(true);
    try {
      await apiFetch("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ email, newPassword }),
      });
      setSignInEmail(email);
      setSignInPassword("");
      setMode("signin");
      setForgotStep("email");
      setOtpState(EMPTY_OTP_STATE);
      setNewPassword("");
      setConfirmNewPassword("");
      const msg = "Password reset successful. Sign in with your new password.";
      setNotice({ type: "success", text: msg });
      showToast("success", "Password Updated", msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Password reset failed.";
      setNotice({ type: "error", text: msg });
      showToast("error", "Reset Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  function updateSignUpField(field, value) {
    setSignUpData((prev) => ({ ...prev, [field]: value }));
    if (signUpErrors[field]) {
      setSignUpErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-zinc-950">
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Loading...</p>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-slate-50 px-4 py-14 dark:bg-zinc-950">
      <Toast ref={toastRef} />
      <div className="fixed right-4 top-4 z-30">
        <ThemeToggle />
      </div>

      <Card
        className={`w-full border border-zinc-200 shadow-sm dark:border-zinc-800 ${
          isPostSignupScreen ? "max-w-2xl" : "max-w-md"
        }`}
      >
        {(mode === "signin" || (mode === "signup" && signUpStep === "details")) && (
          <TabView
            activeIndex={mode === "signin" ? 0 : 1}
            onTabChange={(e) => switchMode(e.index === 0 ? "signin" : "signup")}
            className="mb-4"
          >
            <TabPanel header="Sign In" leftIcon="pi pi-sign-in mr-2" />
            <TabPanel header="Sign Up (New Employee)" leftIcon="pi pi-user-plus mr-2" />
          </TabView>
        )}

        {mode === "forgot" && (
          <div className="mb-6 flex items-center justify-between border-b border-zinc-200 pb-4 dark:border-zinc-800">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              Forgot Password
            </h2>
            <Button
              type="button"
              label="Back to Sign In"
              size="small"
              text
              onClick={() => switchMode("signin")}
            />
          </div>
        )}

        {notice && (
          <Message
            severity={
              notice.type === "error"
                ? "error"
                : notice.type === "success"
                  ? "success"
                  : "info"
            }
            text={notice.text}
            className="mb-5 w-full justify-start"
          />
        )}

        {mode === "signin" && (
          <form onSubmit={handleSignInSubmit} noValidate className="space-y-5">
            <FormField id="signin-email" label="Work Email" required>
              <InputText
                id="signin-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="name@company.com"
                value={signInEmail}
                onChange={(e) => setSignInEmail(e.target.value)}
                className="w-full"
              />
            </FormField>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="signin-password"
                  className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Password
                  <span className="ml-0.5 text-red-500" aria-hidden="true">
                    *
                  </span>
                </label>
                <Button
                  type="button"
                  label="Forgot password?"
                  size="small"
                  link
                  onClick={() => {
                    setForgotEmail(
                      EMAIL_REGEX.test(signInEmail.trim())
                        ? signInEmail.trim()
                        : ""
                    );
                    switchMode("forgot");
                  }}
                  className="p-0 text-xs"
                />
              </div>
              <PasswordInput
                id="signin-password"
                name="password"
                value={signInPassword}
                onChange={setSignInPassword}
                autoComplete="current-password"
              />
            </div>

            <Button
              type="submit"
              label={isSubmitting ? "Signing in..." : "Sign In"}
              icon="pi pi-sign-in"
              loading={isSubmitting}
              disabled={isSubmitting}
              className="w-full"
            />

            <div className="border-t border-zinc-200 pt-3 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setShowDemoHelp((prev) => !prev)}
                className="flex w-full items-center justify-between text-xs font-medium text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                <span>Demo Credentials</span>
                <i
                  className={`pi ${
                    showDemoHelp ? "pi-chevron-up" : "pi-chevron-down"
                  } text-[10px]`}
                />
              </button>
              {showDemoHelp && (
                <div className="mt-2.5 grid grid-cols-1 gap-2 rounded-lg bg-zinc-100 p-2.5 text-xs dark:bg-zinc-900">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-zinc-800 dark:text-zinc-200">
                        Admin
                      </p>
                      <p className="font-mono text-[11px] text-zinc-500">
                        admin@hrms.com / Admin@1234
                      </p>
                    </div>
                    <Button
                      type="button"
                      label="Fill"
                      size="small"
                      outlined
                      onClick={() => {
                        setSignInEmail("admin@hrms.com");
                        setSignInPassword("Admin@1234");
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-zinc-800 dark:text-zinc-200">
                        Employee
                      </p>
                      <p className="font-mono text-[11px] text-zinc-500">
                        employee@hrms.com / Employee@1234
                      </p>
                    </div>
                    <Button
                      type="button"
                      label="Fill"
                      size="small"
                      outlined
                      onClick={() => {
                        setSignInEmail("employee@hrms.com");
                        setSignInPassword("Employee@1234");
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </form>
        )}

        {mode === "signup" && signUpStep === "details" && (
          <form onSubmit={handleSignUpSendOtp} noValidate className="space-y-4">
            <FormField
              id="signup-fullname"
              label="Full Name"
              required
              error={signUpErrors.fullName}
            >
              <InputText
                id="signup-fullname"
                name="fullName"
                type="text"
                autoComplete="name"
                placeholder="Priya Nair"
                value={signUpData.fullName}
                onChange={(e) => updateSignUpField("fullName", e.target.value)}
                invalid={Boolean(signUpErrors.fullName)}
                className="w-full"
              />
            </FormField>

            <FormField
              id="signup-email"
              label="Work Email"
              required
              error={signUpErrors.email}
            >
              <InputText
                id="signup-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="priya.nair@company.com"
                value={signUpData.email}
                onChange={(e) => updateSignUpField("email", e.target.value)}
                invalid={Boolean(signUpErrors.email)}
                className="w-full"
              />
            </FormField>

            <FormField
              id="signup-password"
              label="Password"
              required
              error={signUpErrors.password}
              hint="Min 8 chars with letter & number"
            >
              <PasswordInput
                id="signup-password"
                name="password"
                value={signUpData.password}
                onChange={(val) => updateSignUpField("password", val)}
                autoComplete="new-password"
                hasError={Boolean(signUpErrors.password)}
              />
            </FormField>

            <FormField
              id="signup-confirm"
              label="Confirm Password"
              required
              error={signUpErrors.confirmPassword}
            >
              <PasswordInput
                id="signup-confirm"
                name="confirmPassword"
                value={signUpData.confirmPassword}
                onChange={(val) => updateSignUpField("confirmPassword", val)}
                autoComplete="new-password"
                hasError={Boolean(signUpErrors.confirmPassword)}
              />
            </FormField>

            <Button
              type="submit"
              label={isSubmitting ? "Sending OTP..." : "Send OTP to Email"}
              icon="pi pi-envelope"
              loading={isSubmitting}
              disabled={isSubmitting}
              className="w-full"
            />
          </form>
        )}

        {mode === "signup" && signUpStep === "otp" && (
          <form onSubmit={handleSignUpVerifyOtp} className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  Verify Your Email
                </h2>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  OTP sent to{" "}
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">
                    {signUpData.email.trim()}
                  </span>
                </p>
              </div>
              <Button
                type="button"
                label="Edit details"
                size="small"
                text
                onClick={() => {
                  setSignUpStep("details");
                  setNotice(null);
                }}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                6-Digit OTP
              </label>
              <OtpInput
                value={otpState.otpInput}
                onChange={(nextOtp) =>
                  setOtpState((prev) => ({ ...prev, otpInput: nextOtp }))
                }
                disabled={isSubmitting}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Expires in 10 minutes</span>
              <Button
                type="button"
                label={
                  otpState.cooldownSeconds > 0
                    ? `Resend OTP in ${otpState.cooldownSeconds}s`
                    : "Resend OTP"
                }
                size="small"
                link
                disabled={otpState.cooldownSeconds > 0 || isSubmitting}
                onClick={() =>
                  requestOtp(
                    signUpData.email.trim(),
                    "signup",
                    signUpData.fullName.trim()
                  )
                }
              />
            </div>

            <Button
              type="submit"
              label={isSubmitting ? "Verifying..." : "Verify OTP & Create Account"}
              icon="pi pi-check-circle"
              loading={isSubmitting}
              disabled={isSubmitting || otpState.otpInput.length !== 6}
              className="w-full"
            />
          </form>
        )}

        {mode === "signup" && signUpStep === "complete" && (
          <PostSignupOnboarding
            fullName={createdUser?.fullName || signUpData.fullName.trim()}
            email={createdUser?.email || signUpData.email.trim()}
            emailVerified={true}
            accountStatus="ACTIVE"
            checkEmployeeIdTaken={() => false}
            onSkipToDashboard={() => router.push("/")}
            onSaveAndProceed={handleSaveOnboardingDetails}
          />
        )}

        {mode === "forgot" && forgotStep === "email" && (
          <form onSubmit={handleForgotSendOtp} noValidate className="space-y-5">
            <FormField id="forgot-email" label="Work Email" required>
              <InputText
                id="forgot-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="name@company.com"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                className="w-full"
              />
            </FormField>

            <Button
              type="submit"
              label={isSubmitting ? "Sending Reset OTP..." : "Send OTP to Email"}
              icon="pi pi-envelope"
              loading={isSubmitting}
              disabled={isSubmitting}
              className="w-full"
            />
          </form>
        )}

        {mode === "forgot" && forgotStep === "verify" && (
          <form
            onSubmit={handleForgotVerifyAndReset}
            noValidate
            className="space-y-4"
          >
            <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span>
                Resetting for{" "}
                <strong className="text-zinc-800 dark:text-zinc-200">
                  {forgotEmail.trim()}
                </strong>
              </span>
              <Button
                type="button"
                label="Change email"
                size="small"
                link
                onClick={() => {
                  setForgotStep("email");
                  setNotice(null);
                }}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                6-Digit OTP
              </label>
              <OtpInput
                value={otpState.otpInput}
                onChange={(nextOtp) =>
                  setOtpState((prev) => ({ ...prev, otpInput: nextOtp }))
                }
                disabled={isSubmitting}
              />
            </div>

            <div className="flex justify-end text-xs">
              <Button
                type="button"
                label={
                  otpState.cooldownSeconds > 0
                    ? `Resend OTP in ${otpState.cooldownSeconds}s`
                    : "Resend OTP"
                }
                size="small"
                link
                disabled={otpState.cooldownSeconds > 0 || isSubmitting}
                onClick={() =>
                  requestOtp(forgotEmail.trim(), "reset-password")
                }
              />
            </div>

            <FormField
              id="reset-new-password"
              label="New Password"
              required
              hint="Min 8 chars with letter & number"
            >
              <PasswordInput
                id="reset-new-password"
                name="newPassword"
                value={newPassword}
                onChange={setNewPassword}
                autoComplete="new-password"
              />
            </FormField>

            <FormField
              id="reset-confirm-password"
              label="Confirm New Password"
              required
            >
              <PasswordInput
                id="reset-confirm-password"
                name="confirmNewPassword"
                value={confirmNewPassword}
                onChange={setConfirmNewPassword}
                autoComplete="new-password"
              />
            </FormField>

            <Button
              type="submit"
              label={
                isSubmitting
                  ? "Resetting Password..."
                  : "Verify OTP & Reset Password"
              }
              icon="pi pi-key"
              loading={isSubmitting}
              disabled={isSubmitting}
              className="w-full"
            />
          </form>
        )}
      </Card>
    </div>
  );
}
