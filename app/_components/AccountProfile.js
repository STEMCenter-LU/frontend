"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import { Field, Notice, ProgramField } from "./fields";
import AvailabilityEditor from "./AvailabilityEditor";
import form from "./auth.module.css";
import styles from "@/app/(member)/member.module.css";

// the Account page's profile: each field next to its value, double-click (or Enter) a value to change it in place,
// Save and Cancel show up at the end once something is being edited
// account => the account controller's getAccount, actions => its updateProfile and updateAvailability
export default function AccountProfile({ account, actions }) {
  // a new key => a fresh form: nothing being edited, no old errors (after Cancel or a save)
  const [version, setVersion] = useState(0);
  const [note, setNote] = useState(null);
  const onDone = useCallback((message) => {
    setNote(message);
    setVersion((n) => n + 1);
  }, []);
  const onCancel = useCallback(() => {
    setNote(null);
    setVersion((n) => n + 1);
  }, []);
  const onEditStart = useCallback(() => setNote(null), []);

  return (
    <>
      {note && <Notice tone="success">{note}</Notice>}
      <ProfileForm
        key={version}
        account={account}
        action={actions.updateProfile}
        onDone={onDone}
        onCancel={onCancel}
        onEditStart={onEditStart}
        availability={<AvailabilityEditor week={account.availability} action={actions.updateAvailability} onSaved={setNote} />}
      />
    </>
  );
}

function ProfileForm({ account, action, onDone, onCancel, onEditStart, availability }) {
  const [state, submit, pending] = useActionState((prevState, formData) => action(prevState, formData), { status: "idle" });
  const errors = state.errors ?? {};
  const values = state.values ?? {};
  // the fields open for editing, in the order they were opened
  const [editing, setEditing] = useState([]);

  useEffect(() => {
    if (state.status === "saved") onDone(state.message);
  }, [state, onDone]);

  const edit = (key) => {
    onEditStart();
    setEditing((open) => (open.includes(key) ? open : [...open, key]));
  };
  const isEditing = (key) => editing.includes(key);
  const value = (key) => values[key] ?? account[key];

  return (
    <form action={submit} className={styles.account} noValidate>
      <p className={styles.accountHint}>Double-click a field to change it.</p>
      <dl className={styles.fields}>
        <Row label="Name" editing={isEditing("name")} onEdit={() => edit("name")} display={`${account.firstName} ${account.lastName}`}>
          <div className={form.row}>
            <Field label="First name" name="firstName" hideLabel autoComplete="given-name" maxLength={50} defaultValue={value("firstName")} error={errors.firstName} autoFocus />
            <Field label="Last name" name="lastName" hideLabel autoComplete="family-name" maxLength={50} defaultValue={value("lastName")} error={errors.lastName} />
          </div>
        </Row>

        <Row label="Email" display={account.email} />

        <Row label="Program" editing={isEditing("program")} onEdit={() => edit("program")} display={account.program ?? "Not set"}>
          <ProgramField hideLabel defaultValue={value("program") ?? ""} error={errors.program} autoFocus />
        </Row>

        <Row
          label="Studies"
          editing={isEditing("studies")}
          onEdit={() => edit("studies")}
          display={
            account.startStudyYear
              ? `${account.startStudyYear}–${account.endStudyYear}${account.isAlumni ? " (alumni)" : ""}`
              : "Not set"
          }
        >
          <div className={form.row}>
            <YearSelect label="Started" name="startStudyYear" years={account.studyYearOptions.start} defaultValue={value("startStudyYear")} error={errors.startStudyYear} />
            <YearSelect label="Expected to finish" name="endStudyYear" years={account.studyYearOptions.end} defaultValue={value("endStudyYear")} error={errors.endStudyYear} />
          </div>
        </Row>

        <Row label="Role" display={account.roles.map(capitalize).join(", ")} />
        <Row label="Year" display={account.year ?? "Not set"} />
        <Row label="Institution" display={account.school ?? "Not set"} />

        <Row label="Location" editing={isEditing("location")} onEdit={() => edit("location")} display={account.location} placeholder="Add where you study or meet up">
          <Field label="Location" name="location" hideLabel maxLength={100} placeholder="e.g. Thunder Bay campus, library 2nd floor" defaultValue={value("location") ?? ""} error={errors.location} autoFocus />
        </Row>

        <div className={styles.fieldRow}>
          <dt>Availability</dt>
          <dd>{availability}</dd>
        </div>
      </dl>

      {editing.length > 0 && (
        <div className={styles.saveBar}>
          {state.status === "error" && <Notice tone="error">{state.message}</Notice>}
          <div className={styles.saveActions}>
            <button type="button" className={styles.button} onClick={onCancel} disabled={pending}>
              Cancel
            </button>
            <button type="submit" className={`${styles.button} ${styles.primary}`} disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      )}
    </form>
  );
}

// a read-only row without onEdit; otherwise the value is a button: double-click with a mouse, Enter or Space from the keyboard
function Row({ label, display, placeholder, editing = false, onEdit, children }) {
  return (
    <div className={styles.fieldRow}>
      <dt>{label}</dt>
      <dd>
        {editing ? (
          children
        ) : onEdit ? (
          <button
            type="button"
            className={styles.valueButton}
            title="Double-click to edit"
            aria-label={`${label}: ${display || "not set"}. Edit`}
            // detail 0 => a keyboard press, a mouse needs the double-click
            onClick={(event) => event.detail === 0 && onEdit()}
            onDoubleClick={onEdit}
          >
            {display || <span className={styles.valuePlaceholder}>{placeholder}</span>}
          </button>
        ) : (
          <span className={styles.valueText}>{display}</span>
        )}
      </dd>
    </div>
  );
}

function YearSelect({ label, name, years, defaultValue, error }) {
  return (
    <Field label={label} name={name} error={error}>
      <select
        id={`field-${name}`}
        name={name}
        className={form.input}
        defaultValue={defaultValue ?? ""}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `field-${name}-error` : undefined}
      >
        {!defaultValue && (
          <option value="" disabled>
            Choose…
          </option>
        )}
        {years.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </select>
    </Field>
  );
}

const capitalize = (value) => value[0].toUpperCase() + value.slice(1);
