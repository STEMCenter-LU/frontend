"use client";

import { useActionState, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { DAY_END, WEEKDAYS, checkWeek, describeSlots, nextSlot, timeOptions } from "@/controller/availability";
import { Notice } from "./fields";
import Modal from "./Modal";
import form from "./auth.module.css";
import styles from "@/app/(member)/member.module.css";

const TIMES = timeOptions();

// the Account page's availability: the week at a glance, and a modal to pick each day's times (midnight to midnight),
// with a confirmation step before saving; week => seven days, Monday first; action => the account controller's updateAvailability
export default function AvailabilityEditor({ week, action, onSaved }) {
  const dialog = useRef(null);
  // a fresh copy of the saved week every time the modal opens
  const [opened, setOpened] = useState(0);
  // the modal renders into <body>: it has its own form, and this sits inside the profile's
  const mounted = useSyncExternalStore(noSubscription, () => true, () => false);

  function open() {
    setOpened((n) => n + 1);
    dialog.current.showModal();
  }

  const close = useCallback(() => dialog.current.close(), []);
  const saved = useCallback(
    (message) => {
      dialog.current.close();
      onSaved(message);
    },
    [onSaved],
  );

  return (
    <div className={styles.availability}>
      <ul className={styles.week} onDoubleClick={open} title="Double-click to edit">
        {WEEKDAYS.map(({ day, short, label }, i) => (
          <li key={day} className={styles.weekDay}>
            <abbr title={label} className={styles.weekDayName}>
              {short}
            </abbr>
            <span className={week[i].slots.length ? undefined : styles.valuePlaceholder}>{describeSlots(week[i].slots)}</span>
          </li>
        ))}
      </ul>
      <button type="button" className={styles.button} onClick={open} aria-haspopup="dialog">
        Edit availability
      </button>

      {mounted &&
        createPortal(
          <Modal ref={dialog} title="Availability" titleId="availability-title">
            {opened > 0 && (
              <WeekForm
                key={opened}
                week={week}
                action={action}
                onCancel={close}
                onSaved={saved}
              />
            )}
          </Modal>,
          document.body,
        )}
    </div>
  );
}

// step 1 picks the times, step 2 shows the week back and asks before saving
function WeekForm({ week, action, onCancel, onSaved }) {
  const [draft, setDraft] = useState(() => week.map((day) => ({ ...day, slots: day.slots.map((slot) => ({ ...slot })) })));
  const [step, setStep] = useState("edit");
  const [state, submit, pending] = useActionState((prevState, formData) => action(prevState, formData), { status: "idle" });
  const { errors } = checkWeek(draft);
  const hasErrors = Object.keys(errors).length > 0;

  useEffect(() => {
    if (state.status === "saved") onSaved(state.message);
  }, [state, onSaved]);

  const setSlots = (i, slots) => setDraft((days) => days.map((day, j) => (j === i ? { ...day, slots } : day)));

  if (step === "confirm") {
    return (
      <form action={submit}>
        <input type="hidden" name="availability" value={JSON.stringify(draft)} />
        <p className={styles.confirmBody}>Save this as your weekly availability?</p>
        <ul className={`${styles.week} ${styles.weekConfirm}`}>
          {WEEKDAYS.map(({ day, label }, i) => (
            <li key={day} className={styles.weekDay}>
              <span className={styles.weekDayName}>{label}</span>
              <span className={draft[i].slots.length ? undefined : styles.valuePlaceholder}>{describeSlots(sorted(draft[i].slots))}</span>
            </li>
          ))}
        </ul>
        {state.status === "error" && <Notice tone="error">{state.message}</Notice>}
        <div className={styles.confirmActions}>
          <button type="button" className={styles.button} onClick={() => setStep("edit")} disabled={pending}>
            Back
          </button>
          <button type="submit" className={`${styles.button} ${styles.primary}`} disabled={pending}>
            {pending ? "Saving…" : "Save availability"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div>
      <p className={styles.confirmBody}>Pick the times you&rsquo;re free each day, from midnight to midnight.</p>
      <ol className={styles.dayList}>
        {WEEKDAYS.map(({ day, label }, i) => (
          <DayEditor key={day} label={label} slots={draft[i].slots} error={errors[day]} onChange={(slots) => setSlots(i, slots)} />
        ))}
      </ol>
      <div className={styles.confirmActions}>
        <button type="button" className={styles.button} onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className={`${styles.button} ${styles.primary}`} onClick={() => setStep("confirm")} disabled={hasErrors}>
          Review
        </button>
      </div>
    </div>
  );
}

function DayEditor({ label, slots, error, onChange }) {
  const next = nextSlot(slots);
  const allDay = slots.length === 1 && slots[0].start === 0 && slots[0].end === DAY_END;
  const update = (index, change) => onChange(slots.map((slot, j) => (j === index ? { ...slot, ...change } : slot)));

  return (
    <li className={styles.dayRow} aria-label={label}>
      <div className={styles.dayHeader}>
        <span className={styles.dayName}>{label}</span>
        <div className={styles.dayActions}>
          <button type="button" className={styles.textButton} onClick={() => onChange([{ start: 0, end: DAY_END }])} disabled={allDay}>
            All day
          </button>
          {slots.length > 0 && (
            <button type="button" className={styles.textButton} onClick={() => onChange([])}>
              Clear
            </button>
          )}
        </div>
      </div>

      {slots.length === 0 && <p className={styles.dayEmpty}>Not available</p>}
      {slots.map((slot, index) => (
        <div key={index} className={styles.slot}>
          <TimeSelect label={`${label} time ${index + 1} from`} value={slot.start} options={TIMES.filter((t) => t.value < DAY_END)} onChange={(start) => update(index, { start })} />
          <span aria-hidden="true">–</span>
          <TimeSelect label={`${label} time ${index + 1} until`} value={slot.end} options={TIMES.filter((t) => t.value > 0)} onChange={(end) => update(index, { end })} />
          <button
            type="button"
            className={styles.slotRemove}
            onClick={() => onChange(slots.filter((_, j) => j !== index))}
            aria-label={`Remove ${label} time ${index + 1}`}
          >
            ×
          </button>
        </div>
      ))}

      <button type="button" className={styles.textButton} onClick={() => onChange([...slots, next])} disabled={!next || slots.length >= 12}>
        + Add time
      </button>
      {error && (
        <p className={form.error} role="alert">
          {error}
        </p>
      )}
    </li>
  );
}

function TimeSelect({ label, value, options, onChange }) {
  return (
    <select className={`${form.input} ${styles.timeSelect}`} aria-label={label} value={value} onChange={(event) => onChange(Number(event.target.value))}>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

// nothing to subscribe to: only "in the browser yet?" is read, false while rendering on the server
const noSubscription = () => () => {};

const sorted = (slots) => [...slots].sort((a, b) => a.start - b.start);
