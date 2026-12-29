export default function EmptyState({ message, action }) {
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center">
      <p className="text-sm opacity-60">{message}</p>
      {action}
    </div>
  );
}
