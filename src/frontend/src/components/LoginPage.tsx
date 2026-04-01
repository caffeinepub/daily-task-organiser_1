import { Button } from "@/components/ui/button";
import { BookOpen, Loader2, ShieldCheck } from "lucide-react";
import { motion } from "motion/react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

export function LoginPage() {
  const { login, isLoggingIn, isInitializing } = useInternetIdentity();

  const loading = isLoggingIn || isInitializing;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="w-full max-w-sm"
      >
        {/* Card */}
        <div className="bg-card rounded-2xl border border-border shadow-lg p-8 flex flex-col items-center text-center gap-6">
          {/* Brand */}
          <div className="flex flex-col items-center gap-3">
            <div className="h-14 w-14 rounded-2xl bg-primary flex items-center justify-center shadow-md">
              <BookOpen className="h-7 w-7 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground leading-tight">
                Daily Task Organiser
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                Your Personal Work Diary
              </p>
            </div>
          </div>

          {/* Divider */}
          <div className="w-full border-t border-border" />

          {/* Tagline */}
          <div className="flex flex-col gap-1.5">
            <p className="text-sm text-foreground font-medium">
              Sign in to manage your tasks securely
            </p>
            <p className="text-xs text-muted-foreground">
              Your tasks are private and only accessible to you.
            </p>
          </div>

          {/* Sign in button */}
          <Button
            size="lg"
            className="w-full gap-2 text-sm font-semibold"
            onClick={() => login()}
            disabled={loading}
            data-ocid="login.primary_button"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            {loading ? "Connecting…" : "Sign In with Internet Identity"}
          </Button>

          <p className="text-[11px] text-muted-foreground leading-relaxed">
            New users are automatically registered on first sign-in.
          </p>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground mt-6">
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
