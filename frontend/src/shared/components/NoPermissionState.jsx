import { Link } from 'react-router-dom';
import Card from './Card';

export default function NoPermissionState({
  title = 'Access Restricted',
  description = 'You do not have permission to view this page.',
  body,
  actionTo = '/',
  actionLabel = 'Return Home',
}) {
  const message = body || description;
  return (
    <Card className="mx-auto max-w-lg text-center">
      <h2 className="font-heading text-xl font-semibold text-[#1C2230]">{title}</h2>
      <p className="mt-2 text-sm text-[#4A4F5B]">{message}</p>
      <div className="mt-5 flex justify-center">
        <Link
          to={actionTo}
          className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-5 text-sm font-semibold text-white"
        >
          {actionLabel}
        </Link>
      </div>
    </Card>
  );
}
