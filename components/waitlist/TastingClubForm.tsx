"use client";

import { useRef, useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, Coffee, Mail, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { GlassCard } from "@/components/ui/GlassCard";
import {
  WAITLIST_MOODS,
  submitWaitlist,
  waitlistSchema,
  type WaitlistFormValues,
  type WaitlistMood,
} from "@/lib/waitlist";

type FormField = keyof WaitlistFormValues;
type FormStatus = "idle" | "submitting" | "success" | "error";
type FieldErrors = Partial<Record<FormField, string>>;

const INITIAL_VALUES: WaitlistFormValues = {
  name: "",
  email: "",
  favoriteMood: "",
  consent: false,
};

interface FormState {
  values: WaitlistFormValues;
  errors: FieldErrors;
}

const INITIAL_STATE: FormState = {
  values: INITIAL_VALUES,
  errors: {},
};

const FIELD_ORDER: readonly FormField[] = [
  "name",
  "email",
  "favoriteMood",
  "consent",
];

function validateFieldValue(
  field: FormField,
  value: WaitlistFormValues[FormField],
): string | undefined {
  const parsed = waitlistSchema.shape[field].safeParse(value);
  return parsed.success
    ? undefined
    : (parsed.error.issues[0]?.message ?? "Invalid value.");
}

export function TastingClubForm() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [formState, setFormState] = useState<FormState>(INITIAL_STATE);
  const [status, setStatus] = useState<FormStatus>("idle");
  const [serverMessage, setServerMessage] = useState("");

  const { values, errors } = formState;

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const firstMoodRef = useRef<HTMLDivElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);

  function validateOnBlur(field: FormField) {
    setFormState((prev) => {
      const errorMsg = validateFieldValue(field, prev.values[field]);
      const nextErrors = { ...prev.errors };
      if (errorMsg) {
        nextErrors[field] = errorMsg;
      } else {
        delete nextErrors[field];
      }
      return { ...prev, errors: nextErrors };
    });
  }

  function updateField<K extends FormField>(
    field: K,
    value: WaitlistFormValues[K],
    alwaysValidate = false,
  ) {
    setFormState((prev) => {
      const nextValues = { ...prev.values, [field]: value };
      const shouldValidate = alwaysValidate || Boolean(prev.errors[field]);
      if (!shouldValidate) {
        return { ...prev, values: nextValues };
      }
      const errorMsg = validateFieldValue(field, value);
      const nextErrors = { ...prev.errors };
      if (errorMsg) {
        nextErrors[field] = errorMsg;
      } else {
        delete nextErrors[field];
      }
      return { values: nextValues, errors: nextErrors };
    });
  }

  function focusField(field: FormField) {
    if (field === "name") {
      nameRef.current?.focus();
    } else if (field === "email") {
      emailRef.current?.focus();
    } else if (field === "favoriteMood") {
      const firstChip = firstMoodRef.current?.querySelector("button");
      firstChip?.focus();
    } else if (field === "consent") {
      consentRef.current?.focus();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;

    const parsed = waitlistSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as FormField | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFormState((prev) => ({ ...prev, errors: nextErrors }));
      setStatus("idle");

      const firstInvalid = FIELD_ORDER.find((field) => nextErrors[field]);
      if (firstInvalid) {
        requestAnimationFrame(() => focusField(firstInvalid));
      }
      return;
    }

    setFormState((prev) => ({ ...prev, errors: {} }));
    setStatus("submitting");
    setServerMessage("");

    try {
      const result = await submitWaitlist(parsed.data);
      if (!result.ok) {
        setStatus("error");
        setServerMessage(result.message);
        return;
      }
      setStatus("success");
      setServerMessage(result.message);
    } catch {
      setStatus("error");
      setServerMessage(
        "Something went wrong in the preview form. Please try again.",
      );
    }
  }

  function handleMoodSelect(mood: WaitlistMood) {
    updateField("favoriteMood", mood);
  }

  function handleReset() {
    setFormState(INITIAL_STATE);
    setStatus("idle");
    setServerMessage("");
  }

  return (
    <div className="border-t border-border pt-12">
      <GlassCard
        as="section"
        id="tasting-club"
        aria-labelledby="tasting-club-heading"
        padding="lg"
        className="reveal-up scroll-mt-28"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="min-w-0 lg:col-span-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <Mail
                className="h-4 w-4 text-accent-text"
                aria-hidden="true"
              />
              <span className="text-xs font-medium uppercase tracking-widest text-accent-text">
                Tasting Club
              </span>
              <Chip variant="accent">Preview Waitlist</Chip>
            </div>

            <h2
              id="tasting-club-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-fg sm:text-4xl"
            >
              Join the Tasting Club
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-fg-muted sm:text-base">
              Pick the coffee mood you lean toward and test our early-access
              signup. This demo checks your inputs locally and does not store
              or send personal data yet.
            </p>
          </div>

          <div className="min-w-0 lg:col-span-7">
            {status === "success" ? (
              <motion.div
                role="status"
                aria-live="polite"
                initial={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0, y: 10 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.35 }}
                className="editorial-card rounded-2xl p-6 sm:p-7"
              >
                <div className="flex items-start gap-4">
                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-accent-border bg-accent-soft text-accent-text">
                    <Coffee className="h-6 w-6" aria-hidden="true" />
                    <motion.span
                      aria-hidden="true"
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1, scale: 1 }
                          : { opacity: 0, scale: 0.6, y: 4 }
                      }
                      animate={
                        prefersReducedMotion
                          ? { opacity: 1, scale: 1 }
                          : { opacity: 1, scale: 1, y: 0 }
                      }
                      transition={{
                        duration: prefersReducedMotion ? 0 : 0.45,
                        delay: prefersReducedMotion ? 0 : 0.1,
                      }}
                      className="absolute -right-1.5 -top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-accent text-accent-ink shadow-sm"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                    </motion.span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-xl font-semibold text-fg sm:text-2xl">
                        Preview complete, {values.name.trim()}
                      </h3>
                      <Chip variant="accent" className="text-xs">
                        {values.favoriteMood}
                      </Chip>
                    </div>

                    <p className="mt-2 text-sm leading-relaxed text-fg-muted sm:text-base">
                      {serverMessage}
                    </p>

                    <div className="mt-5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleReset}
                        className="border border-border bg-bg"
                      >
                        Reset preview form
                      </Button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <form
                noValidate
                onSubmit={handleSubmit}
                className="editorial-card flex flex-col gap-5 rounded-2xl p-5 sm:p-7"
              >
                {status === "error" && serverMessage && (
                  <div
                    role="alert"
                    className="rounded-2xl border border-danger-border bg-danger-soft px-4 py-3 text-sm text-danger"
                  >
                    {serverMessage}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="waitlist-name"
                      className="block text-sm font-medium text-fg"
                    >
                      Name
                    </label>
                    <input
                      ref={nameRef}
                      id="waitlist-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      value={values.name}
                      onChange={(event) => updateField("name", event.target.value)}
                      onBlur={() => validateOnBlur("name")}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={
                        errors.name ? "waitlist-name-error" : undefined
                      }
                      placeholder="Your first name"
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                    />
                    {errors.name && (
                      <p
                        id="waitlist-name-error"
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-danger"
                      >
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="waitlist-email"
                      className="block text-sm font-medium text-fg"
                    >
                      Email
                    </label>
                    <input
                      ref={emailRef}
                      id="waitlist-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={values.email}
                      onChange={(event) => updateField("email", event.target.value)}
                      onBlur={() => validateOnBlur("email")}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={
                        errors.email ? "waitlist-email-error" : undefined
                      }
                      placeholder="you@example.com"
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                    />
                    {errors.email && (
                      <p
                        id="waitlist-email-error"
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-danger"
                      >
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <fieldset
                  aria-invalid={Boolean(errors.favoriteMood)}
                  aria-describedby={
                    errors.favoriteMood ? "waitlist-mood-error" : undefined
                  }
                >
                  <legend className="text-sm font-medium text-fg">
                    Favorite coffee mood
                  </legend>
                  <div
                    ref={firstMoodRef}
                    className="mt-2 flex flex-wrap gap-2"
                  >
                    {WAITLIST_MOODS.map((mood) => (
                      <Chip
                        key={mood}
                        variant="outline"
                        selected={values.favoriteMood === mood}
                        onClick={() => handleMoodSelect(mood)}
                      >
                        {mood}
                      </Chip>
                    ))}
                  </div>
                  {errors.favoriteMood && (
                    <p
                      id="waitlist-mood-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-danger"
                    >
                      {errors.favoriteMood}
                    </p>
                  )}
                </fieldset>

                <div>
                  <label
                    htmlFor="waitlist-consent"
                    className="flex cursor-pointer items-start gap-3 text-sm text-fg-muted"
                  >
                    <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
                      <input
                        ref={consentRef}
                        id="waitlist-consent"
                        name="consent"
                        type="checkbox"
                        checked={values.consent}
                        onChange={(event) =>
                          updateField("consent", event.target.checked, true)
                        }
                        onBlur={() => validateOnBlur("consent")}
                        aria-invalid={Boolean(errors.consent)}
                        aria-describedby={
                          errors.consent ? "waitlist-consent-error" : undefined
                        }
                        className="peer h-5 w-5 cursor-pointer appearance-none rounded-md border border-border bg-bg checked:border-accent-border checked:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                      />
                      <Check
                        className="pointer-events-none absolute h-3.5 w-3.5 text-accent-ink opacity-0 peer-checked:opacity-100"
                        aria-hidden="true"
                      />
                    </span>
                    <span>
                      I agree to receive early-access Tasting Club notes when
                      signups go live.
                    </span>
                  </label>
                  {errors.consent && (
                    <p
                      id="waitlist-consent-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-danger"
                    >
                      {errors.consent}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-fg-muted">
                    Demo preview · nothing is stored yet
                  </span>
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={status === "submitting"}
                    className="w-full sm:w-auto"
                  >
                    {status === "submitting"
                      ? "Sending preview..."
                      : "Join the Tasting Club"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
