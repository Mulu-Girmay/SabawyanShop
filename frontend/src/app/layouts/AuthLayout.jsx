import { Link, Outlet } from 'react-router-dom';

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-stone-50 px-4 py-10">
      <Link to="/" className="mb-6 flex items-center gap-2 text-2xl font-bold text-emerald-900">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-800 text-amber-300 text-base">
          ሰ
        </span>
        <span>SabawyanShop</span>
      </Link>
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <Outlet />
      </div>
    </div>
  );
}
