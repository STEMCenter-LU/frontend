"use client";

import { useEffect, useState } from "react";
import { PASSWORD_MAX, PASSWORD_MIN, passwordChecklist } from "@/controller/password";
import { findProgram, searchPrograms } from "@/controller/program";
import styles from "./auth.module.css";

export function Field({ label, name, error, aside, children, idPrefix = "field", hideLabel = false, ...inputProps }) {
  const id = `${idPrefix}-${name}`;
  return (
    <div className={styles.field}>
      <div className={hideLabel ? styles.srOnly : styles.labelRow}>
        <label className={styles.label} htmlFor={id}>
          {label}
        </label>
        {aside}
      </div>
      {children ?? (
        <input
          id={id}
          name={name}
          className={styles.input}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          {...inputProps}
        />
      )}
      {error && (
        <p id={`${id}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}

export function PasswordField({ label = "Password", name = "password", error, aside, isNew = false }) {
  const [visible, setVisible] = useState(false);
  const [value, setValue] = useState("");
  const id = `field-${name}`;
  const describedBy = [isNew && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

  return (
    <Field label={label} name={name} error={error} aside={aside}>
      <div className={styles.passwordWrap}>
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          className={styles.input}
          autoComplete={isNew ? "new-password" : "current-password"}
          minLength={isNew ? PASSWORD_MIN : undefined}
          maxLength={PASSWORD_MAX}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onInput={isNew ? (event) => setValue(event.target.value) : undefined}
        />
        <button
          type="button"
          className={styles.reveal}
          onClick={() => setVisible((v) => !v)}
          aria-controls={id}
          aria-pressed={visible}
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      {isNew && (
        <ul id={`${id}-hint`} className={styles.rules}>
          {passwordChecklist(value).map((rule) => (
            <li key={rule.id} className={rule.met ? styles.ruleMet : undefined}>
              <span className={styles.ruleMark} aria-hidden="true">
                {rule.met ? "✓" : "•"}
              </span>
              {rule.label}
              {rule.met && <span className={styles.srOnly}> (done)</span>}
            </li>
          ))}
        </ul>
      )}
    </Field>
  );
}

export function ProgramField({ label = "Program", name = "program", error, defaultValue = "", hideLabel = false, autoFocus }) {
  const id = `field-${name}`;
  const listId = `${id}-options`;
  const optionId = (program) => `${id}-${program.id}`;

  const [query, setQuery] = useState(defaultValue);
  const [selected, setSelected] = useState(() => findProgram(defaultValue));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const groups = searchPrograms(selected && query === selected.label ? "" : query);
  const options = groups.flatMap((group) => group.programs);
  const activeProgram = open ? options[active] : undefined;
  const activeId = activeProgram ? optionId(activeProgram) : undefined;

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView?.({ block: "nearest" });
  }, [activeId]);

  function choose(program) {
    setSelected(program);
    setQuery(program.label);
    setOpen(false);
    setActive(-1);
  }

  function onChange(event) {
    setQuery(event.target.value);
    setSelected(null);
    setOpen(true);
    setActive(event.target.value.trim() ? 0 : -1);
  }

  function onKeyDown(event) {
    const last = options.length - 1;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setActive(event.key === "ArrowDown" ? 0 : last);
      } else if (options.length) {
        const step = event.key === "ArrowDown" ? 1 : -1;
        setActive((i) => (i + step + options.length) % options.length);
      }
    } else if (event.key === "Enter" && activeProgram) {
      event.preventDefault();
      choose(activeProgram);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
    }
  }

  function onBlur() {
    setOpen(false);
    if (selected) return;
    const match = findProgram(query) ?? (query.trim() && options.length === 1 ? options[0] : null);
    if (match) choose(match);
  }

  const describedBy = [`${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");

  return (
    <Field label={label} name={name} error={error} hideLabel={hideLabel}>
      <div className={styles.combobox}>
        <input
          id={id}
          name={`${name}Query`}
          className={styles.input}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={activeId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          autoComplete="off"
          spellCheck={false}
          placeholder="Start typing, e.g. Software"
          required
          maxLength={100}
          value={query}
          autoFocus={autoFocus}
          onChange={onChange}
          onKeyDown={onKeyDown}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={onBlur}
        />
        <input type="hidden" name={name} value={selected?.label ?? ""} />

        {open && (
          <div className={styles.popover}>
            {options.length ? (
              <ul id={listId} role="listbox" aria-label="STEM Hub programs" className={styles.options}>
                {groups.map((group) => (
                  <li key={group.type} role="presentation">
                    <div id={`${listId}-${group.type}`} className={styles.optionGroup} aria-hidden="true">
                      {group.label}
                    </div>
                    <ul role="group" aria-labelledby={`${listId}-${group.type}`} className={styles.options}>
                      {group.programs.map((program) => (
                        <li
                          key={program.id}
                          id={optionId(program)}
                          role="option"
                          aria-selected={program === activeProgram}
                          className={`${styles.option} ${program === selected ? styles.optionPicked : ""}`}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => choose(program)}
                        >
                          {program.label}
                          {(program.note || program.coop) && (
                            <span className={styles.optionDetail}>
                              {[program.note, program.coop && "co-op option"].filter(Boolean).join(" · ")}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            ) : (
              <p id={listId} className={styles.optionEmpty} role="status">
                No STEM Hub program matches “{query.trim()}”.
              </p>
            )}
          </div>
        )}
      </div>
      <p id={`${id}-hint`} className={styles.hint}>
        Pick your program from the list.
      </p>
    </Field>
  );
}

export function SubmitButton({ pending, children, pendingLabel = "Working" }) {
  return (
    <button type="submit" className={styles.button} disabled={pending}>
      {pending ? `${pendingLabel}…` : children}
    </button>
  );
}

export function Notice({ tone = "info", children }) {
  const toneClass = tone === "error" ? styles.noticeError : tone === "success" ? styles.noticeSuccess : "";
  return (
    <div className={`${styles.notice} ${toneClass}`} role={tone === "error" ? "alert" : "status"}>
      {children}
    </div>
  );
}
