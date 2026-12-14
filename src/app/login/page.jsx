import { AuthPortal } from "@/components/AuthPortal";

export const metadata = {
  title: "Sign In | Employee Portal",
  description:
    "Sign in, register as a new employee with email OTP verification, or reset your password.",
};

export default function LoginPage() {
  return <AuthPortal />;
}
