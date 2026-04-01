import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  BookOpen,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { createActorWithConfig } from "../config";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useGetCallerUserProfile,
  useLinkEmailProfile,
} from "../hooks/useQueries";
import { hashPassword } from "../utils/auth";

// ---- Validation helpers ----
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const digitsOnly = (s: string) => s.replace(/\D/g, "");

function validateEmail(v: string) {
  if (!v) return "Email is required";
  if (!emailRegex.test(v)) return "Enter a valid email address";
  return "";
}
function validateMobile(v: string) {
  if (!v) return "Mobile number is required";
  if (digitsOnly(v).length < 10)
    return "Enter a valid mobile number (min 10 digits)";
  return "";
}
function validatePassword(v: string) {
  if (!v) return "Password is required";
  if (v.length < 8) return "Password must be at least 8 characters";
  return "";
}

type SignupData = {
  name: string;
  mobile: string;
  email: string;
  company: string;
  role: string;
  password: string;
  confirmPassword: string;
};

type SignupErrors = Partial<Record<keyof SignupData, string>>;

type AuthView = "login" | "signup" | "forgot";

export function AuthPage() {
  const { login, isLoggingIn, identity } = useInternetIdentity();
  const { data: userProfile, isLoading: profileLoading } =
    useGetCallerUserProfile();
  const linkEmailProfile = useLinkEmailProfile();

  const [view, setView] = useState<AuthView>("login");

  // Pending auth ref stores email+hash between verify and II login
  const pendingAuthRef = useRef<{ email: string; passwordHash: string } | null>(
    null,
  );

  // --- Sign-in state ---
  const [signinEmail, setSigninEmail] = useState("");
  const [signinPassword, setSigninPassword] = useState("");
  const [signinShowPass, setSigninShowPass] = useState(false);
  const [signinError, setSigninError] = useState("");
  const [signinLoading, setSigninLoading] = useState(false);

  // --- Signup state ---
  const [signup, setSignup] = useState<SignupData>({
    name: "",
    mobile: "",
    email: "",
    company: "",
    role: "",
    password: "",
    confirmPassword: "",
  });
  const [signupErrors, setSignupErrors] = useState<SignupErrors>({});
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [signupLoading, setSignupLoading] = useState(false);
  const [signupError, setSignupError] = useState("");

  // --- Forgot password state ---
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotEmailError, setForgotEmailError] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotOtpError, setForgotOtpError] = useState("");
  const [forgotNewPass, setForgotNewPass] = useState("");
  const [forgotNewPassError, setForgotNewPassError] = useState("");
  const [forgotConfirmPass, setForgotConfirmPass] = useState("");
  const [forgotConfirmPassError, setForgotConfirmPassError] = useState("");
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [forgotDemoOtp, setForgotDemoOtp] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState(false);

  const isAnonymous = !identity || identity.getPrincipal().isAnonymous();

  // When II auth completes: link email profile
  useEffect(() => {
    if (
      !isAnonymous &&
      !profileLoading &&
      userProfile === null &&
      pendingAuthRef.current &&
      !linkEmailProfile.isPending &&
      !linkEmailProfile.isSuccess
    ) {
      const { email, passwordHash } = pendingAuthRef.current;
      linkEmailProfile.mutate(
        { email, passwordHash },
        {
          onSuccess: () => {
            pendingAuthRef.current = null;
          },
          onError: () => {
            pendingAuthRef.current = null;
          },
        },
      );
    }
  }, [isAnonymous, profileLoading, userProfile, linkEmailProfile]);

  // ---- Sign-in submit ----
  const handleSignin = async () => {
    setSigninError("");
    if (!signinEmail.trim()) {
      setSigninError("Email is required");
      return;
    }
    if (!emailRegex.test(signinEmail)) {
      setSigninError("Enter a valid email address");
      return;
    }
    if (!signinPassword) {
      setSigninError("Password is required");
      return;
    }
    setSigninLoading(true);
    try {
      const hash = await hashPassword(signinPassword);
      const actor = await createActorWithConfig();
      const result = await actor.verifyEmailPassword(
        signinEmail.trim().toLowerCase(),
        hash,
      );
      if ("err" in result) {
        setSigninError("Invalid email or password");
        return;
      }
      pendingAuthRef.current = {
        email: signinEmail.trim().toLowerCase(),
        passwordHash: hash,
      };
      login();
    } catch {
      setSigninError("Something went wrong. Please try again.");
    } finally {
      setSigninLoading(false);
    }
  };

  // ---- Signup submit ----
  const handleSignup = async () => {
    setSignupError("");
    const errors: SignupErrors = {};
    if (!signup.name.trim()) errors.name = "Full name is required";
    const mErr = validateMobile(signup.mobile);
    if (mErr) errors.mobile = mErr;
    const eErr = validateEmail(signup.email);
    if (eErr) errors.email = eErr;
    if (!signup.company.trim()) errors.company = "Company is required";
    if (!signup.role) errors.role = "Please select a role";
    const pErr = validatePassword(signup.password);
    if (pErr) errors.password = pErr;
    if (!signup.confirmPassword)
      errors.confirmPassword = "Please confirm your password";
    else if (signup.password !== signup.confirmPassword)
      errors.confirmPassword = "Passwords do not match";

    setSignupErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSignupLoading(true);
    try {
      const hash = await hashPassword(signup.password);
      const actor = await createActorWithConfig();
      const result = await actor.registerEmailUser(
        signup.email.trim().toLowerCase(),
        hash,
        {
          name: signup.name.trim(),
          mobile: signup.mobile.trim(),
          email: signup.email.trim().toLowerCase(),
          company: signup.company.trim(),
          role: signup.role,
        },
      );
      if ("err" in result) {
        setSignupError(result.err);
        return;
      }
      pendingAuthRef.current = {
        email: signup.email.trim().toLowerCase(),
        passwordHash: hash,
      };
      login();
    } catch {
      setSignupError("Something went wrong. Please try again.");
    } finally {
      setSignupLoading(false);
    }
  };

  // ---- Forgot password: send OTP ----
  const handleSendOtp = async () => {
    setForgotEmailError("");
    setForgotError("");
    const eErr = validateEmail(forgotEmail);
    if (eErr) {
      setForgotEmailError(eErr);
      return;
    }
    setForgotLoading(true);
    try {
      const actor = await createActorWithConfig();
      const result = await actor.generatePasswordResetOtp(
        forgotEmail.trim().toLowerCase(),
      );
      if ("err" in result) {
        setForgotError(result.err);
        return;
      }
      setForgotDemoOtp(result.ok);
      setForgotStep(2);
    } catch {
      setForgotError("Something went wrong. Please try again.");
    } finally {
      setForgotLoading(false);
    }
  };

  // ---- Forgot password: reset password ----
  const handleResetPassword = async () => {
    setForgotOtpError("");
    setForgotNewPassError("");
    setForgotConfirmPassError("");
    setForgotError("");

    let hasError = false;
    if (!forgotOtp.trim()) {
      setForgotOtpError("OTP is required");
      hasError = true;
    }
    const pErr = validatePassword(forgotNewPass);
    if (pErr) {
      setForgotNewPassError(pErr);
      hasError = true;
    }
    if (!forgotConfirmPass) {
      setForgotConfirmPassError("Please confirm your new password");
      hasError = true;
    } else if (forgotNewPass !== forgotConfirmPass) {
      setForgotConfirmPassError("Passwords do not match");
      hasError = true;
    }
    if (hasError) return;

    setForgotLoading(true);
    try {
      const hash = await hashPassword(forgotNewPass);
      const actor = await createActorWithConfig();
      const result = await actor.resetPasswordWithOtp(
        forgotEmail.trim().toLowerCase(),
        forgotOtp.trim(),
        hash,
      );
      if ("err" in result) {
        setForgotError(result.err);
        return;
      }
      setForgotSuccess(true);
      setTimeout(() => {
        setView("login");
        setForgotEmail("");
        setForgotOtp("");
        setForgotNewPass("");
        setForgotConfirmPass("");
        setForgotStep(1);
        setForgotDemoOtp("");
        setForgotSuccess(false);
      }, 2000);
    } catch {
      setForgotError("Something went wrong. Please try again.");
    } finally {
      setForgotLoading(false);
    }
  };

  // ---- Loading: linking profile ----
  if (linkEmailProfile.isPending && !isAnonymous) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">
            Setting up your account…
          </p>
        </div>
      </div>
    );
  }

  const isLoading = signinLoading || isLoggingIn;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="flex items-center gap-3 mb-8 justify-center">
          <div className="h-12 w-12 rounded-2xl bg-primary flex items-center justify-center shadow-md">
            <BookOpen className="h-6 w-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">
              Daily Task Organiser
            </h1>
            <p className="text-xs text-muted-foreground">
              Your Personal Work Diary
            </p>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {view === "forgot" ? (
            <motion.div
              key="forgot"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25 }}
              className="bg-card rounded-2xl shadow-lg border border-border overflow-hidden"
            >
              <div className="p-6">
                <button
                  type="button"
                  onClick={() => {
                    setView("login");
                    setForgotStep(1);
                    setForgotEmail("");
                    setForgotOtp("");
                    setForgotNewPass("");
                    setForgotConfirmPass("");
                    setForgotDemoOtp("");
                    setForgotError("");
                    setForgotEmailError("");
                  }}
                  className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-5 transition-colors"
                  data-ocid="forgot.link"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Sign In
                </button>

                <h2 className="text-lg font-bold text-foreground mb-1">
                  Reset Password
                </h2>
                <p className="text-sm text-muted-foreground mb-5">
                  {forgotStep === 1
                    ? "Enter your email to receive an OTP"
                    : "Enter the OTP and your new password"}
                </p>

                {forgotSuccess && (
                  <div
                    className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 mb-4"
                    data-ocid="forgot.success_state"
                  >
                    <p className="text-sm text-green-800 font-medium">
                      ✓ Password reset successfully! Redirecting to login…
                    </p>
                  </div>
                )}

                {forgotError && (
                  <p
                    className="text-xs text-destructive mb-3"
                    data-ocid="forgot.error_state"
                  >
                    {forgotError}
                  </p>
                )}

                <AnimatePresence mode="wait">
                  {forgotStep === 1 ? (
                    <motion.div
                      key="step1"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex flex-col gap-4"
                    >
                      <Field label="Email Address" error={forgotEmailError}>
                        <Input
                          type="email"
                          placeholder="your@email.com"
                          value={forgotEmail}
                          onChange={(e) => {
                            setForgotEmail(e.target.value);
                            setForgotEmailError("");
                          }}
                          data-ocid="forgot.input"
                        />
                      </Field>
                      <Button
                        onClick={handleSendOtp}
                        disabled={forgotLoading}
                        className="w-full"
                        data-ocid="forgot.submit_button"
                      >
                        {forgotLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : null}
                        {forgotLoading ? "Sending OTP…" : "Send OTP"}
                      </Button>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="step2"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex flex-col gap-4"
                    >
                      {forgotDemoOtp && (
                        <div
                          className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-2"
                          data-ocid="forgot.panel"
                        >
                          <ShieldCheck className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                          <p className="text-sm text-amber-800">
                            Demo OTP:{" "}
                            <span className="font-bold tracking-widest">
                              {forgotDemoOtp}
                            </span>{" "}
                            (in production this would be emailed)
                          </p>
                        </div>
                      )}
                      <Field label="Enter OTP" error={forgotOtpError}>
                        <Input
                          placeholder="6-digit OTP"
                          value={forgotOtp}
                          maxLength={6}
                          onChange={(e) => {
                            setForgotOtp(e.target.value.replace(/\D/g, ""));
                            setForgotOtpError("");
                          }}
                          data-ocid="forgot.input"
                        />
                      </Field>
                      <Field label="New Password" error={forgotNewPassError}>
                        <Input
                          type="password"
                          placeholder="Min 8 characters"
                          value={forgotNewPass}
                          onChange={(e) => {
                            setForgotNewPass(e.target.value);
                            setForgotNewPassError("");
                          }}
                          data-ocid="forgot.input"
                        />
                      </Field>
                      <Field
                        label="Confirm New Password"
                        error={forgotConfirmPassError}
                      >
                        <Input
                          type="password"
                          placeholder="Re-enter new password"
                          value={forgotConfirmPass}
                          onChange={(e) => {
                            setForgotConfirmPass(e.target.value);
                            setForgotConfirmPassError("");
                          }}
                          data-ocid="forgot.input"
                        />
                      </Field>
                      <Button
                        onClick={handleResetPassword}
                        disabled={forgotLoading || forgotSuccess}
                        className="w-full"
                        data-ocid="forgot.submit_button"
                      >
                        {forgotLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : null}
                        {forgotLoading ? "Resetting…" : "Reset Password"}
                      </Button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="auth"
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.25 }}
              className="bg-card rounded-2xl shadow-lg border border-border overflow-hidden"
            >
              <Tabs
                defaultValue="signin"
                value={view === "login" ? "signin" : "signup"}
                onValueChange={(v) =>
                  setView(v === "signin" ? "login" : "signup")
                }
                className="w-full"
              >
                <TabsList className="w-full rounded-none border-b border-border bg-muted/50 h-12">
                  <TabsTrigger
                    value="signin"
                    className="flex-1 text-sm font-semibold"
                    data-ocid="auth.tab"
                  >
                    Sign In
                  </TabsTrigger>
                  <TabsTrigger
                    value="signup"
                    className="flex-1 text-sm font-semibold"
                    data-ocid="auth.tab"
                  >
                    Create Account
                  </TabsTrigger>
                </TabsList>

                {/* ---- SIGN IN ---- */}
                <TabsContent
                  value="signin"
                  className="p-6 focus-visible:outline-none"
                >
                  <div className="flex flex-col gap-5">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="signin-email">Email Address</Label>
                      <Input
                        id="signin-email"
                        type="email"
                        placeholder="your@email.com"
                        value={signinEmail}
                        onChange={(e) => {
                          setSigninEmail(e.target.value);
                          setSigninError("");
                        }}
                        data-ocid="signin.input"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="signin-pass">Password</Label>
                      <div className="relative">
                        <Input
                          id="signin-pass"
                          type={signinShowPass ? "text" : "password"}
                          placeholder="Enter your password"
                          value={signinPassword}
                          onChange={(e) => {
                            setSigninPassword(e.target.value);
                            setSigninError("");
                          }}
                          className="pr-10"
                          data-ocid="signin.input"
                        />
                        <button
                          type="button"
                          onClick={() => setSigninShowPass((p) => !p)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {signinShowPass ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {signinError && (
                      <p
                        className="text-xs text-destructive"
                        data-ocid="signin.error_state"
                      >
                        {signinError}
                      </p>
                    )}

                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => setView("forgot")}
                        className="text-xs text-primary hover:underline font-medium"
                        data-ocid="forgot.link"
                      >
                        Forgot Password?
                      </button>
                    </div>

                    <Button
                      onClick={handleSignin}
                      disabled={isLoading}
                      className="w-full"
                      data-ocid="signin.submit_button"
                    >
                      {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : null}
                      {isLoading ? "Authenticating…" : "Sign In"}
                    </Button>
                  </div>
                </TabsContent>

                {/* ---- SIGN UP ---- */}
                <TabsContent
                  value="signup"
                  className="p-6 focus-visible:outline-none"
                >
                  <div className="flex flex-col gap-4">
                    {signupError && (
                      <p
                        className="text-xs text-destructive"
                        data-ocid="signup.error_state"
                      >
                        {signupError}
                      </p>
                    )}

                    <Field label="Full Name" error={signupErrors.name}>
                      <Input
                        placeholder="Jane Doe"
                        value={signup.name}
                        onChange={(e) => {
                          setSignup((p) => ({ ...p, name: e.target.value }));
                          setSignupErrors((p) => ({ ...p, name: "" }));
                        }}
                        data-ocid="signup.input"
                      />
                    </Field>

                    <Field label="Mobile Number" error={signupErrors.mobile}>
                      <Input
                        placeholder="+91 98765 43210"
                        value={signup.mobile}
                        onChange={(e) => {
                          setSignup((p) => ({ ...p, mobile: e.target.value }));
                          setSignupErrors((p) => ({ ...p, mobile: "" }));
                        }}
                        data-ocid="signup.input"
                      />
                    </Field>

                    <Field label="Email" error={signupErrors.email}>
                      <Input
                        type="email"
                        placeholder="jane@company.com"
                        value={signup.email}
                        onChange={(e) => {
                          setSignup((p) => ({ ...p, email: e.target.value }));
                          setSignupErrors((p) => ({ ...p, email: "" }));
                        }}
                        data-ocid="signup.input"
                      />
                    </Field>

                    <Field label="Company" error={signupErrors.company}>
                      <Input
                        placeholder="Acme Corp"
                        value={signup.company}
                        onChange={(e) => {
                          setSignup((p) => ({ ...p, company: e.target.value }));
                          setSignupErrors((p) => ({ ...p, company: "" }));
                        }}
                        data-ocid="signup.input"
                      />
                    </Field>

                    <Field label="Role" error={signupErrors.role}>
                      <Select
                        value={signup.role}
                        onValueChange={(v) => {
                          setSignup((p) => ({ ...p, role: v }));
                          setSignupErrors((p) => ({ ...p, role: "" }));
                        }}
                      >
                        <SelectTrigger data-ocid="signup.select">
                          <SelectValue placeholder="Select your role" />
                        </SelectTrigger>
                        <SelectContent>
                          {[
                            "Employee",
                            "Manager",
                            "Director",
                            "CTO",
                            "CEO",
                            "Other",
                          ].map((r) => (
                            <SelectItem key={r} value={r}>
                              {r}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>

                    <Field label="Password" error={signupErrors.password}>
                      <div className="relative">
                        <Input
                          type={showPass ? "text" : "password"}
                          placeholder="Min 8 characters"
                          value={signup.password}
                          onChange={(e) => {
                            setSignup((p) => ({
                              ...p,
                              password: e.target.value,
                            }));
                            setSignupErrors((p) => ({ ...p, password: "" }));
                          }}
                          className="pr-10"
                          data-ocid="signup.input"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass((p) => !p)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showPass ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </Field>

                    <Field
                      label="Confirm Password"
                      error={signupErrors.confirmPassword}
                    >
                      <div className="relative">
                        <Input
                          type={showConfirm ? "text" : "password"}
                          placeholder="Re-enter your password"
                          value={signup.confirmPassword}
                          onChange={(e) => {
                            setSignup((p) => ({
                              ...p,
                              confirmPassword: e.target.value,
                            }));
                            setSignupErrors((p) => ({
                              ...p,
                              confirmPassword: "",
                            }));
                          }}
                          className="pr-10"
                          data-ocid="signup.input"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirm((p) => !p)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showConfirm ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </Field>

                    <Button
                      onClick={handleSignup}
                      disabled={signupLoading || isLoggingIn}
                      className="w-full mt-1"
                      data-ocid="signup.submit_button"
                    >
                      {signupLoading || isLoggingIn ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : null}
                      {signupLoading || isLoggingIn
                        ? "Creating Account…"
                        : "Create Account"}
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="text-xs text-center text-muted-foreground mt-6">
          © {new Date().getFullYear()}.{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-primary transition-colors"
          >
            Built with caffeine.ai
          </a>
        </p>
      </motion.div>
    </div>
  );
}

// ---- Helper component ----
function Field({
  label,
  error,
  children,
}: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      {children}
      {error && (
        <p className="text-xs text-destructive" data-ocid="form.error_state">
          {error}
        </p>
      )}
    </div>
  );
}
