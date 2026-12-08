export default function EmptyState({ title = 'No items found', description, body, action }) {
  const message = description || body;
  return (
    <div className="rounded-[12px] border border-[#DDD6C5] bg-white p-8 text-center sm:p-10">
      <p className="font-heading text-lg font-medium text-[#1C2230]">{title}</p>
      {message && <p className="mt-1.5 text-sm text-[#4A4F5B]">{message}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
