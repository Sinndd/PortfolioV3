export default function Noise() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[2] noise-bg opacity-[0.07] mix-blend-overlay"
      style={{ backgroundSize: "200px 200px" }}
    />
  );
}
