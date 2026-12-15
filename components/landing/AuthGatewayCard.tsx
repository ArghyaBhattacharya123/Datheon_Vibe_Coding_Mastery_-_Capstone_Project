"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, MailCheck, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { GlassCard } from "@/components/ui/GlassCard";
import {
  fetchIsAdminSlotAvailable,
  fetchIsCurrentUserAdmin,
} from "@/lib/admin";
import { signInSchema, signUpSchema } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/cn";

type AuthMode = "signin" | "signup";
type AuthField = "name" | "email" | "password";
type FieldErrors = Partial<Record<AuthField, string>>;

interface AuthValues {
  name: string;
  email: string;
  password: string;
}

const INITIAL_VALUES: AuthValues = {
  name: "",
  email: "",
  password: "",
};

const FIELD_ORDER: readonly AuthField[] = ["name", "email", "password"];

export function AuthGatewayCard() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [values, setValues] = useState<AuthValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [adminSlotAvailable, setAdminSlotAvailable] = useState(false);
  const [claimAdmin, setClaimAdmin] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("authError") === "confirmation_failed") {
      Promise.resolve().then(() => {
        setAuthError(
          "Your email verification link expired or could not be verified. Please sign in or create an account again.",
        );
      });
    }
  }, []);

  useEffect(() => {
    let active = true;
    void fetchIsAdminSlotAvailable().then((available) => {
      if (!active) return;
      setAdminSlotAvailable(available);
      if (!available) {
        setClaimAdmin(false);
      }
    });
    return () => {
      active = false;
    };
  }, [mode]);

  function validateSingleField(field: AuthField, nextValues: AuthValues) {
    if (mode === "signin" && field === "name") return undefined;
    const schema = mode === "signup" ? signUpSchema : signInSchema;
    const shape = schema.shape as Record<string, { safeParse: (v: unknown) => { success: boolean; error?: { issues: Array<{ message: string }> } } }>;
    const fieldSchema = shape[field];
    if (!fieldSchema) return undefined;
    const parsed = fieldSchema.safeParse(nextValues[field]);
    return parsed.success
      ? undefined
      : (parsed.error?.issues[0]?.message ?? "Invalid value.");
  }

  function updateField(field: AuthField, value: string) {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);
    if (errors[field]) {
      const msg = validateSingleField(field, nextValues);
      setErrors((prev) => {
        const next = { ...prev };
        if (msg) next[field] = msg;
        else delete next[field];
        return next;
      });
    }
  }

  function handleBlur(field: AuthField) {
    const msg = validateSingleField(field, values);
    setErrors((prev) => {
      const next = { ...prev };
      if (msg) next[field] = msg;
      else delete next[field];
      return next;
    });
  }

  function focusField(field: AuthField) {
    if (field === "name") nameRef.current?.focus();
    else if (field === "email") emailRef.current?.focus();
    else if (field === "password") passwordRef.current?.focus();
  }

  function handleSwitchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrors({});
    setAuthError(null);
    setConfirmationEmail(null);
    if (nextMode === "signin") {
      setClaimAdmin(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const schema = mode === "signup" ? signUpSchema : signInSchema;
    const payload =
      mode === "signup"
        ? values
        : { email: values.email, password: values.password };

    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as AuthField | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      const firstInvalid = FIELD_ORDER.find((field) => nextErrors[field]);
      if (firstInvalid) {
        requestAnimationFrame(() => focusField(firstInvalid));
      }
      return;
    }

    setErrors({});
    setAuthError(null);
    setSubmitting(true);

    try {
      const supabase = createClient();
      const trimmedEmail = values.email.trim();

      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password: values.password,
        });

        if (error) {
          setAuthError(
            error.message || "Unable to sign in. Check your email and password.",
          );
          setSubmitting(false);
          return;
        }

        const isAdmin = await fetchIsCurrentUserAdmin();
        router.push(isAdmin ? "/admin" : "/explore");
        router.refresh();
        return;
      }

      const wantsAdminClaim = adminSlotAvailable && claimAdmin;
      if (wantsAdminClaim) {
        document.cookie =
          "brewpath_pending_admin_claim=1; Path=/; Max-Age=3600; SameSite=Lax";
      } else {
        document.cookie =
          "brewpath_pending_admin_claim=; Path=/; Max-Age=0; SameSite=Lax";
      }

      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password: values.password,
        options: {
          data: {
            full_name: values.name.trim(),
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        document.cookie =
          "brewpath_pending_admin_claim=; Path=/; Max-Age=0; SameSite=Lax";
        setAuthError(
          error.message || "Unable to create your account right now.",
        );
        setSubmitting(false);
        return;
      }

      if (data.session) {
        document.cookie =
          "brewpath_pending_admin_claim=; Path=/; Max-Age=0; SameSite=Lax";
        let claimed = false;

        if (wantsAdminClaim) {
          const { data: claimOk } = await supabase.rpc("claim_admin_role");
          claimed = claimOk === true;
          const stillOpen = await fetchIsAdminSlotAvailable();
          setAdminSlotAvailable(stillOpen);
          if (!stillOpen) {
            setClaimAdmin(false);
          }
        }

        const isAdmin = claimed || (await fetchIsCurrentUserAdmin());
        router.push(isAdmin ? "/admin" : "/explore");
        router.refresh();
        return;
      }

      setConfirmationEmail(trimmedEmail);
      setSubmitting(false);
    } catch {
      setAuthError("Network error while contacting authentication service.");
      setSubmitting(false);
    }
  }

  return (
    <div className="border-t border-border pt-12">
      <GlassCard
        as="section"
        id="auth-gateway"
        aria-labelledby="auth-gateway-heading"
        padding="lg"
        className="reveal-up scroll-mt-28"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="min-w-0 lg:col-span-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <KeyRound
                className="h-4 w-4 text-accent-text"
                aria-hidden="true"
              />
              <span className="text-xs font-medium uppercase tracking-widest text-accent-text">
                Tasting Room Access
              </span>
              <Chip variant="accent">Tasting Club Account</Chip>
            </div>

            <h2
              id="auth-gateway-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-fg sm:text-4xl"
            >
              Step inside the Coffee Book
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-fg-muted sm:text-base">
              Sign in or create your Brewpath account to unlock the complete
              Coffee Book, tasting journal, and mock order gateway.
            </p>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <div className="editorial-card rounded-2xl p-5 sm:p-7">
              {confirmationEmail ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex flex-col items-start gap-4 py-2"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-accent-border bg-accent-soft text-accent-text">
                    <MailCheck className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-2">
                    <h3 className="font-serif text-2xl font-semibold text-fg">
                      Check your inbox to verify
                    </h3>
                    <p className="text-sm leading-relaxed text-fg-muted">
                      We sent a confirmation link to{" "}
                      <span className="font-medium text-fg">
                        {confirmationEmail}
                      </span>
                      . Open the link in your email to verify your account and
                      step straight into the Coffee Book.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Button
                      type="button"
                      variant="primary"
                      size="md"
                      onClick={() => handleSwitchMode("signin")}
                    >
                      <span>Back to Sign In</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div
                    role="tablist"
                    aria-label="Account mode"
                    className="mb-5 inline-flex w-full rounded-full border border-border bg-bg p-1 sm:w-auto"
                  >
                    <button
                      role="tab"
                      type="button"
                      aria-selected={mode === "signin"}
                      onClick={() => handleSwitchMode("signin")}
                      className={cn(
                        "flex-1 cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-none",
                        mode === "signin"
                          ? "bg-accent text-accent-ink shadow-sm"
                          : "text-fg-muted hover:text-fg",
                      )}
                    >
                      Sign In
                    </button>
                    <button
                      role="tab"
                      type="button"
                      aria-selected={mode === "signup"}
                      onClick={() => handleSwitchMode("signup")}
                      className={cn(
                        "flex-1 cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-none",
                        mode === "signup"
                          ? "bg-accent text-accent-ink shadow-sm"
                          : "text-fg-muted hover:text-fg",
                      )}
                    >
                      Create Account
                    </button>
                  </div>

                  {authError && (
                    <div
                      role="alert"
                      className="mb-4 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-xs font-medium text-danger"
                    >
                      {authError}
                    </div>
                  )}

                  <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
                {mode === "signup" && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-sm font-medium text-fg"
                    >
                      Name
                    </label>
                    <input
                      ref={nameRef}
                      id="auth-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      value={values.name}
                      onChange={(event) => updateField("name", event.target.value)}
                      onBlur={() => handleBlur("name")}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? "auth-name-error" : undefined}
                      placeholder="Your name"
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                    />
                    {errors.name && (
                      <p
                        id="auth-name-error"
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-danger"
                      >
                        {errors.name}
                      </p>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-sm font-medium text-fg"
                    >
                      Email
                    </label>
                    <input
                      ref={emailRef}
                      id="auth-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={values.email}
                      onChange={(event) => updateField("email", event.target.value)}
                      onBlur={() => handleBlur("email")}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={
                        errors.email ? "auth-email-error" : undefined
                      }
                      placeholder="you@example.com"
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                    />
                    {errors.email && (
                      <p
                        id="auth-email-error"
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-danger"
                      >
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-sm font-medium text-fg"
                    >
                      Password
                    </label>
                    <input
                      ref={passwordRef}
                      id="auth-password"
                      name="password"
                      type="password"
                      autoComplete={
                        mode === "signup" ? "new-password" : "current-password"
                      }
                      value={values.password}
                      onChange={(event) =>
                        updateField("password", event.target.value)
                      }
                      onBlur={() => handleBlur("password")}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={
                        errors.password ? "auth-password-error" : undefined
                      }
                      placeholder="At least 8 characters"
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                    />
                    {errors.password && (
                      <p
                        id="auth-password-error"
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-danger"
                      >
                        {errors.password}
                      </p>
                    )}
                  </div>
                </div>

                {mode === "signup" && adminSlotAvailable && (
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-accent-border bg-accent-soft px-3.5 py-2.5 text-sm transition-colors hover:border-accent motion-reduce:transition-none">
                    <input
                      type="checkbox"
                      checked={claimAdmin}
                      onChange={(event) => setClaimAdmin(event.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-accent"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 font-medium text-fg">
                        <ShieldCheck
                          className="h-4 w-4 shrink-0 text-accent-text"
                          aria-hidden="true"
                        />
                        <span>Create Account as Admin</span>
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-fg-muted">
                        Claim the single Brewpath administrator slot to manage
                        registered accounts and database records.
                      </span>
                    </span>
                  </label>
                )}

                <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={submitting}
                    className="w-full sm:w-auto"
                  >
                    <span>
                      {submitting
                        ? mode === "signup"
                          ? "Creating account..."
                          : "Signing in..."
                        : mode === "signup"
                          ? "Create Account & Explore"
                          : "Sign In & Explore"}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>

                <p className="text-xs text-fg-muted">
                  Secured with Supabase Auth. Passwords must be at least 8 characters.
                </p>
              </form>
              </>
              )}
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
