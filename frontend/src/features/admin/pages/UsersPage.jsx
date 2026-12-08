import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { adminApi } from '../api';
import {
  Badge,
  Button,
  EmptyState,
  Input,
  PageHeader,
  Select,
  Table,
  TableSkeleton,
} from '../../../shared/components';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    adminApi
      .getUsers({ ...(search && { search }), ...(role && { role }) })
      .then((res) => setUsers(res.data || []))
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [role]);

  const toggleSuspend = async (u) => {
    try {
      await adminApi.suspendUser(u._id, {
        suspend: u.isActive,
        reason: u.isActive ? 'Suspended by admin' : 'Reinstated by admin',
      });
      toast.success(u.isActive ? 'User suspended' : 'User reinstated');
      load();
    } catch (err) {
      toast.error(err.message || 'Action failed');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Users"
        subtitle="Search, inspect, suspend or reinstate platform accounts."
      />

      <div className="flex flex-wrap gap-3">
        <div className="min-w-[220px] flex-1">
          <Input
            aria-label="Search users"
            placeholder="Search by name, email, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="w-44">
          <Select
            aria-label="Role filter"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            options={[
              { value: '', label: 'All roles' },
              { value: 'buyer', label: 'Buyers' },
              { value: 'seller', label: 'Sellers' },
              { value: 'admin', label: 'Admins' },
            ]}
          />
        </div>
        <Button onClick={load}>Search</Button>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : users.length === 0 ? (
        <EmptyState title="No users matched" />
      ) : (
        <Table
          rows={users}
          columns={[
            {
              key: 'user',
              label: 'User',
              render: (u) => (
                <div>
                  <p className="font-semibold">{u.fullName}</p>
                  <p className="text-xs text-[#4A4F5B]">{u.email || u.phone}</p>
                </div>
              ),
            },
            {
              key: 'roles',
              label: 'Roles',
              render: (u) => (u.roles || ['user']).join(', '),
            },
            {
              key: 'status',
              label: 'Status',
              render: (u) => <Badge status={u.isActive ? 'active' : 'suspended'} />,
            },
            {
              key: 'actions',
              label: 'Actions',
              render: (u) => (
                <div className="flex flex-wrap gap-2">
                  <Link
                    to={`/admin/users/${u._id}`}
                    className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#DDD6C5] px-3 text-xs font-semibold"
                  >
                    Detail
                  </Link>
                  <Button
                    variant={u.isActive ? 'danger' : 'success'}
                    onClick={() => toggleSuspend(u)}
                  >
                    {u.isActive ? 'Suspend' : 'Reinstate'}
                  </Button>
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
