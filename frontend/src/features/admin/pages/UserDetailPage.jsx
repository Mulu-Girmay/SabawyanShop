import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { adminApi } from '../api';
import {
  Badge,
  Button,
  Card,
  AdminEntitySkeleton,
  EmptyState,
  PageHeader,
} from '../../../shared/components';

export default function UserDetailPage() {
  const { id } = useParams();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    adminApi
      .getUser(id)
      .then((res) => setUser(res.data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const toggleSuspend = async () => {
    try {
      await adminApi.suspendUser(id, { suspend: user.isActive });
      toast.success('Status updated');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed');
    }
  };

  if (loading) return <AdminEntitySkeleton withStats />;
  if (!user) return <EmptyState title="User not found" />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={user.fullName}
        subtitle={`@${user.username} | ${user.email || user.phone}`}
        actions={
          <div className="flex items-center gap-2">
            <Badge status={user.isActive ? 'active' : 'suspended'} />
            <Button variant={user.isActive ? 'danger' : 'success'} onClick={toggleSuspend}>
              {user.isActive ? 'Suspend' : 'Reinstate'}
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs text-[#4A4F5B]">Listings</p>
          <p className="mt-1 font-heading text-2xl font-bold">{user.stats?.productCount ?? 0}</p>
        </Card>
        <Card>
          <p className="text-xs text-[#4A4F5B]">Orders</p>
          <p className="mt-1 font-heading text-2xl font-bold">{user.stats?.orderCount ?? 0}</p>
        </Card>
        <Card>
          <p className="text-xs text-[#4A4F5B]">Rentals</p>
          <p className="mt-1 font-heading text-2xl font-bold">{user.stats?.bookingCount ?? 0}</p>
        </Card>
      </div>

      <Card className="space-y-3">
        <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Recent activity</h2>
        {(user.activityLogs || []).length === 0 ? (
          <p className="text-sm text-[#4A4F5B]">No recorded audit activity for this user.</p>
        ) : (
          <ul className="divide-y divide-[#EDE5D4] text-sm">
            {user.activityLogs.map((log) => (
              <li key={log._id} className="py-2">
                <span className="font-semibold">{log.action}</span> — {log.entityType} ({new Date(log.createdAt).toLocaleString()})
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
