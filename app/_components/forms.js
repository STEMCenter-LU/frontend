"use client";

import { Suspense, useActionState } from "react";
import Link from "next/link";
import * as auth from "@/controller/auth";
import { studyYears } from "@/controller/program";
import { Field, Notice, PasswordField, ProgramField, SubmitButton } from "./fields";
import styles from "./auth.module.css";

const initial = { status: "idle", values: {}, errors: {} };

// Wrapping each server action in a client function means React queues a submit made before
// hydration (slow connection, JS still loading) and replays it once the form hydrates.
// Passed directly, a server action falls back to a full-page POST, and with Cache Components
// that page comes back from the static shell without the action's result.
const replayable = (action) => (prevState, formData) => action(prevState, formData);
const signIn = replayable(auth.signIn);
const signUp = replayable(auth.signUp);
const resendVerification = replayable(auth.resendVerification);
const confirmEmail = replayable(auth.confirmEmail);
const forgotPassword = replayable(auth.forgotPassword);
const resetPassword = replayable(auth.resetPassword);
const devSignIn = replayable(auth.devSignIn);

const DEV_ROLES = [
  { role: "student", label: "Student" },
  { role: "moderator", label: "Moderator" },
  { role: "admin", label: "Admin" },
];

// returnTo => a hidden `next` field streamed in from the page's ?next=, so sign-in goes back there
export function SignInForm({ notice, returnTo }) {
  const [state, action, pending] = useActionState(signIn, initial);
  const [resendState, resendAction, resending] = useActionState(resendVerification, initial);

  return (
    <>
      <form action={action} className={styles.form} noValidate>
        {state.status === "idle" && notice}
        {state.status === "error" && <Notice tone="error">{state.message}</Notice>}
        {state.status === "unverified" && <Notice>{state.message}</Notice>}
        {returnTo}

        <Field
          label="School email"
          name="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          placeholder="name@lakeheadu.ca"
          required
          defaultValue={state.values?.email}
        />
        <PasswordField
          aside={
            <Link href="/forgot-password" className={`${styles.link} ${styles.labelAside}`}>
              Forgot password?
            </Link>
          }
        />
        <SubmitButton pending={pending} pendingLabel="Signing in">
          Sign in
        </SubmitButton>
      </form>

      {state.status === "unverified" && (
        <form action={resendAction} className={styles.alt}>
          <input type="hidden" name="email" value={state.values?.email ?? ""} />
          {resendState.status === "sent" ? (
            <span>{resendState.message}</span>
          ) : (
            <button type="submit" className={styles.linkButton} disabled={resending}>
              {resending ? "Sending…" : "Send a new confirmation link"}
            </button>
          )}
        </form>
      )}

      <p className={styles.alt}>
        New here?{" "}
        <Link href="/sign-up" className={styles.link}>
          Create an account
        </Link>
      </p>
    </>
  );
}

// development only (the sign-in page renders it under `next dev`): one click signs in as a seeded
// Computer Science student at Lakehead's STEM Hub, the clicked button's role is sent with the form
export function DevSignIn({ returnTo }) {
  const [state, action, pending] = useActionState(devSignIn, initial);

  return (
    <form action={action} className={styles.dev} aria-labelledby="dev-sign-in">
      <h2 id="dev-sign-in" className={styles.devTitle}>
        Developer sign-in
      </h2>
      <p className={styles.devDescription}>
        Skip the account and sign in as a Computer Science (HBSc) student at Lakehead&rsquo;s STEM Hub. Only shown in
        development.
      </p>
      {state.status === "error" && <Notice tone="error">{state.message}</Notice>}
      {returnTo}
      <div className={styles.devRoles}>
        {DEV_ROLES.map(({ role, label }) => (
          <button key={role} type="submit" name="role" value={role} className={styles.devButton} disabled={pending}>
            {label}
          </button>
        ))}
      </div>
    </form>
  );
}

function StudyYears({ values, errors }) {
  const years = studyYears();
  return (
    <>
      <YearField
        label="Started"
        name="startStudyYear"
        years={years.start}
        defaultValue={values.startStudyYear || years.defaultStart}
        error={errors.startStudyYear}
      />
      <YearField
        label="Expected to finish"
        name="endStudyYear"
        years={years.end}
        defaultValue={values.endStudyYear || years.defaultEnd}
        error={errors.endStudyYear}
      />
    </>
  );
}

// same size and labels as StudyYears, so nothing shifts when the real pickers stream in
function StudyYearsPlaceholder() {
  return (
    <>
      <YearField label="Started" name="startStudyYear" years={[]} disabled />
      <YearField label="Expected to finish" name="endStudyYear" years={[]} disabled />
    </>
  );
}

function YearField({ label, name, years, defaultValue, error, disabled }) {
  return (
    <Field label={label} name={name} error={error}>
      <select
        id={`field-${name}`}
        name={name}
        className={styles.input}
        defaultValue={defaultValue}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `field-${name}-error` : undefined}
      >
        {years.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, initial);
  const errors = state.errors ?? {};
  const values = state.values ?? {};

  if (state.status === "sent") {
    return <CheckInbox email={values.email} message={state.message} />;
  }

  return (
    <>
      <form action={action} className={styles.form} noValidate>
        {state.status === "error" && !Object.keys(errors).length && <Notice tone="error">{state.message}</Notice>}

        <Field
          label="School email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="name@lakeheadu.ca"
          required
          defaultValue={values.email}
          error={errors.email}
        />
        <div className={styles.row}>
          <Field
            label="First name"
            name="firstName"
            autoComplete="given-name"
            required
            maxLength={50}
            defaultValue={values.firstName}
            error={errors.firstName}
          />
          <Field
            label="Last name"
            name="lastName"
            autoComplete="family-name"
            required
            maxLength={50}
            defaultValue={values.lastName}
            error={errors.lastName}
          />
        </div>
        <ProgramField defaultValue={values.program} error={errors.program} />
        <div className={styles.row}>
          {/* the year lists read the clock, so they render per request; the rest of the form stays in the static shell */}
          <Suspense fallback={<StudyYearsPlaceholder />}>
            <StudyYears values={values} errors={errors} />
          </Suspense>
        </div>
        <PasswordField isNew error={errors.password} />
        <SubmitButton pending={pending} pendingLabel="Creating account">
          Create account
        </SubmitButton>
      </form>

      <p className={styles.alt}>
        Already have an account?{" "}
        <Link href="/sign-in" className={styles.link}>
          Sign in
        </Link>
      </p>
    </>
  );
}

function CheckInbox({ email, message }) {
  const [state, action, pending] = useActionState(resendVerification, { ...initial, values: { email } });

  return (
    <div className={styles.form}>
      <Notice tone="success">{message}</Notice>
      <p className={styles.description}>
        We sent it to <strong>{email}</strong>. The link expires in 24 hours. Check your junk folder if it
        doesn&rsquo;t show up in a minute.
      </p>
      <form action={action} className={styles.alt}>
        <input type="hidden" name="email" value={email ?? ""} />
        {state.status === "sent" ? (
          <span>Sent again.</span>
        ) : (
          <button type="submit" className={styles.linkButton} disabled={pending}>
            {pending ? "Sending…" : "Resend the link"}
          </button>
        )}
      </form>
    </div>
  );
}

export function ConfirmEmailForm({ token }) {
  const [state, action, pending] = useActionState(confirmEmail, initial);

  if (state.status === "done") {
    return (
      <div className={styles.form}>
        <Notice tone="success">{state.message}</Notice>
        <Link href="/sign-in" className={styles.button}>
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className={styles.form}>
      {state.status === "error" && <Notice tone="error">{state.message}</Notice>}
      <input type="hidden" name="token" value={token} />
      <SubmitButton pending={pending} pendingLabel="Confirming">
        Confirm my email
      </SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotPassword, initial);

  if (state.status === "sent") {
    return (
      <div className={styles.form}>
        <Notice tone="success">{state.message}</Notice>
        <p className={styles.alt}>
          <Link href="/sign-in" className={styles.link}>
            Back to sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <>
      <form action={action} className={styles.form} noValidate>
        {state.status === "error" && <Notice tone="error">{state.message}</Notice>}
        <Field
          label="School email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="name@lakeheadu.ca"
          required
          defaultValue={state.values?.email}
        />
        <SubmitButton pending={pending} pendingLabel="Sending">
          Send reset link
        </SubmitButton>
      </form>
      <p className={styles.alt}>
        <Link href="/sign-in" className={styles.link}>
          Back to sign in
        </Link>
      </p>
    </>
  );
}

export function ResetPasswordForm({ token }) {
  const [state, action, pending] = useActionState(resetPassword, initial);
  const errors = state.errors ?? {};

  return (
    <form action={action} className={styles.form} noValidate>
      {state.status === "error" && !errors.password && (
        <Notice tone="error">
          {state.message}{" "}
          <Link href="/forgot-password" className={styles.link}>
            Get a new link
          </Link>
        </Notice>
      )}
      <input type="hidden" name="token" value={token} />
      <PasswordField label="New password" isNew error={errors.password} />
      <SubmitButton pending={pending} pendingLabel="Saving">
        Set new password
      </SubmitButton>
    </form>
  );
}
