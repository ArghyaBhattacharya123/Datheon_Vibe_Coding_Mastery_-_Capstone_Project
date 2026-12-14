export function SkyBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 select-none overflow-hidden"
    >
      <div className="sky-morning absolute inset-0 opacity-100 transition-opacity duration-[600ms] ease-out motion-reduce:transition-none dark:opacity-0" />
      <div className="sky-night absolute inset-0 opacity-0 transition-opacity duration-[600ms] ease-out motion-reduce:transition-none dark:opacity-100" />
    </div>
  );
}
