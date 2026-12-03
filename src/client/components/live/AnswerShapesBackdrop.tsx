/** Faint outlines of the four answer shapes, the same backdrop as the app's quiz screens. Needs a `relative` parent. */
export function AnswerShapesBackdrop() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 size-full"
      fill="none"
      stroke="white"
      strokeOpacity="0.08"
      strokeWidth="14"
      strokeLinejoin="round"
    >
      <path d="M1290 70l190 330h-380z" />
      <rect x="1180" y="560" width="300" height="300" rx="24" transform="rotate(12 1330 710)" />
      <circle cx="840" cy="800" r="150" />
      <path d="M700 40l130 130-130 130-130-130z" />
      <path d="M190 660l130 226H60z" />
      <rect x="40" y="-70" width="220" height="220" rx="20" transform="rotate(-14 150 40)" />
    </svg>
  );
}
