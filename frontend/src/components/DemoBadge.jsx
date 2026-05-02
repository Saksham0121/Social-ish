// Tells visitors the people and chats are sample data, so the demo isn't mistaken for a live service.
export default function DemoBadge() {
  return (
    <p className="pointer-events-none fixed bottom-4 right-3 z-30 hidden sm:block rounded-full border border-paper-line bg-paper-card/90 px-3 py-1 text-xs font-extrabold text-ink-soft shadow-sm backdrop-blur sm:right-4">
      Demo · sample data
    </p>
  );
}
