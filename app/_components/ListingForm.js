"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { Field, Notice, SubmitButton } from "./fields";
import PhotoPicker from "./PhotoPicker";
import form from "./auth.module.css";
import styles from "@/app/(member)/member.module.css";

// the create and edit modals' form; action => the listing controller's createListing or editListing
// initialValues => the listing being edited, id => sent along so editListing knows which one
// onDone(message) once the action answers with doneStatus
export default function ListingForm({ action, options, id, initialValues = {}, doneStatus, onDone, submitLabel, pendingLabel }) {
  // the listing's photos and any new ones, in order; sent with the form as keepImages (backend urls) and photos (files)
  const [photos, setPhotos] = useState(() => (initialValues.images ?? []).map((image) => ({ key: image.url, url: image.url, src: image.src })));
  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  // new photos are previewed from object URLs, let them go when the form closes
  useEffect(() => () => photosRef.current.forEach((photo) => photo.file && URL.revokeObjectURL(photo.src)), []);

  const [state, submit, pending] = useActionState(
    (prevState, formData) => {
      for (const photo of photosRef.current) {
        if (photo.file) formData.append("photos", photo.file);
        else formData.append("keepImages", photo.url);
      }
      return action(prevState, formData);
    },
    { status: "idle", values: initialValues, errors: {} },
  );
  const errors = state.errors ?? {};
  const values = state.values ?? {};
  const { limits } = options;
  // the create and manage modals can both be in the page, each form gets its own field ids
  const idPrefix = `listing${useId()}`;
  const [description, setDescription] = useState(values.description ?? "");
  const [category, setCategory] = useState(values.category ?? "");

  useEffect(() => {
    if (state.status === doneStatus) onDone(state.message);
  }, [state, doneStatus, onDone]);

  // after a failed submit, focus the first field that needs fixing
  const formRef = useRef(null);
  useEffect(() => {
    if (state.status === "error") formRef.current?.querySelector('[aria-invalid="true"]')?.focus();
  }, [state]);

  return (
    <form ref={formRef} action={submit} className={form.form} noValidate>
      {state.status === "error" && <Notice tone="error">{state.message}</Notice>}
      {id && <input type="hidden" name="id" value={id} />}

      <PhotoPicker photos={photos} onChange={setPhotos} error={errors.photos ?? errors.images} idPrefix={idPrefix} />

      <Field
        idPrefix={idPrefix}
        label="Title"
        name="title"
        required
        minLength={limits.titleMin}
        maxLength={limits.titleMax}
        placeholder="e.g. Calculus: Early Transcendentals, 9th ed."
        defaultValue={values.title}
        error={errors.title}
        autoFocus
      />

      <div className={form.row}>
        <SelectField
          idPrefix={idPrefix}
          label="Category"
          name="category"
          options={options.categories}
          defaultValue={values.category}
          onChange={setCategory}
          error={errors.category}
        />
        <SelectField
          idPrefix={idPrefix}
          label="Condition"
          name="condition"
          options={options.conditions}
          defaultValue={values.condition}
          error={errors.condition}
        />
      </div>

      <div className={form.row}>
        <Field
          idPrefix={idPrefix}
          label="Price (CAD)"
          name="price"
          inputMode="decimal"
          required
          placeholder="e.g. 45.50, or 0 for free"
          defaultValue={values.price}
          error={errors.price}
        />
        <Field
          idPrefix={idPrefix}
          label={category === "textbook" ? "ISBN" : "ISBN (textbooks)"}
          name="isbn"
          inputMode="numeric"
          autoComplete="off"
          maxLength={17}
          placeholder="Optional"
          defaultValue={values.isbn}
          error={errors.isbn}
        />
      </div>
      <Field
        idPrefix={idPrefix}
        label="Description"
        name="description"
        error={errors.description}
        aside={
          <span className={`${form.hint} ${description.length > limits.descriptionMax ? form.error : ""}`}>
            {description.length}/{limits.descriptionMax}
          </span>
        }
      >
        <textarea
          id={`${idPrefix}-description`}
          name="description"
          className={`${form.input} ${styles.textarea}`}
          rows={5}
          placeholder="Edition, wear, what's included, where to meet…"
          defaultValue={values.description}
          onInput={(event) => setDescription(event.target.value)}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? `${idPrefix}-description-error` : undefined}
        />
      </Field>

      <SubmitButton pending={pending} pendingLabel={pendingLabel}>
        {submitLabel}
      </SubmitButton>
    </form>
  );
}

// uncontrolled like the inputs: React resets the form after each submit, back to defaultValue (the submitted values)
// a select only takes defaultValue when it mounts, so a new one is keyed in when the submitted value changes
function SelectField({ label, name, options, error, defaultValue, onChange, idPrefix }) {
  return (
    <Field label={label} name={name} error={error} idPrefix={idPrefix}>
      <select
        key={defaultValue ?? ""}
        id={`${idPrefix}-${name}`}
        name={name}
        className={form.input}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${idPrefix}-${name}-error` : undefined}
        defaultValue={defaultValue ?? ""}
        onChange={onChange && ((event) => onChange(event.target.value))}
      >
        <option value="" disabled>
          Choose…
        </option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}
