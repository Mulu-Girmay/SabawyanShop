import { Link } from 'react-router-dom';
import { Card } from '../../../shared/components';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg py-12">
      <Card className="text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#3B5B92]">404</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold text-[#1F2F5C]">Page not found</h1>
        <p className="mt-2 text-sm text-[#4A4F5B]">
          The page you requested does not exist or has moved.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-5 text-sm font-semibold text-white"
          >
            Go home
          </Link>
          <Link
            to="/shop"
            className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#DDD6C5] bg-white px-5 text-sm font-semibold text-[#1C2230]"
          >
            Browse catalog
          </Link>
        </div>
      </Card>
    </div>
  );
}

