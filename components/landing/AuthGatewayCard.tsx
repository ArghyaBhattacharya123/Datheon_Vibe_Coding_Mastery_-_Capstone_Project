"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { GlassCard } from "@/components/ui/GlassCard";
import {
  deriveDisplayNameFromEmail,
  saveMockUser,
  signInSchema,
  signUpSchema,
} from "@/lib/auth";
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
  const [submitting, setSubmitting] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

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
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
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
    setSubmitting(true);

    const displayName =
      mode === "signup"
        ? values.name.trim()
        : deriveDisplayNameFromEmail(values.email);

    saveMockUser({
      name: displayName,
      email: values.email.trim(),
    });
    router.push("/explore");
  }

  function handleQuickDemoEnter() {
    if (submitting) return;
    setSubmitting(true);
    saveMockUser({
      name: "Demo Explorer",
      email: "demo@brewpath.app",
    });
    router.push("/explore");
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
              <Chip variant="accent">Frontend Preview</Chip>
            </div>

            <h2
              id="auth-gateway-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-fg sm:text-4xl"
            >
              Step inside the Coffee Book
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-fg-muted sm:text-base">
              Sign in or create a local preview profile to open all 18 drinks
              and place mock orders—or jump straight in with Quick Demo Enter.
            </p>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <div className="editorial-card rounded-2xl p-5 sm:p-7">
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
                      placeholder="At least 6 characters"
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

                <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={submitting}
                    className="w-full sm:w-auto"
                  >
                    <span>
                      {mode === "signup"
                        ? "Create Account & Explore"
                        : "Sign In & Explore"}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleQuickDemoEnter}
                    disabled={submitting}
                    className="w-full border border-border bg-bg sm:w-auto"
                  >
                    <Sparkles
                      className="h-3.5 w-3.5 text-accent-text"
                      aria-hidden="true"
                    />
                    <span>Quick Demo Enter</span>
                  </Button>
                </div>

                <p className="text-xs text-fg-muted">
                  Preview mode: credentials are validated locally in your
                  browser (`localStorage`) without a backend yet.
                </p>
              </form>
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
