// brand mark: a meter dial with its needle
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 17a9 9 0 0 1 18 0" stroke="currentColor" strokeWidth="2" />
      <path d="M12 17 7.5 10.5" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="17" r="2" fill="currentColor" />
    </svg>
  );
}
