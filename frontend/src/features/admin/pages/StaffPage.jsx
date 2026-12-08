import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { adminApi } from '../api';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  NoPermissionState,
  PageHeader,
  Select,
  SidePanel,
  Table,
  TableSkeleton,
} from '../../../shared/components';

const MODERATOR_PERMISSIONS = [
  'moderate_listings',
  'review_sellers',
  'resolve_disputes',
  'manage_content',
  'view_reports',
];

export default function StaffPage() {
  const currentUser = useSelector((s) => s.auth.user);
  const isSuper =
    currentUser?.roles?.includes('super_admin') ||
    currentUser?.adminSecurity?.adminTier === 'super_admin';

  const [staff, setStaff] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState(null);
  const [tier, setTier] = useState('staff_admin');
  const [permissions, setPermissions] = useState(['moderate_listings', 'resolve_disputes']);
  const [saving, setSaving] = useState(false);

  const load = () => {
    if (!isSuper) {
      setLoading(false);
      return;
    }
    setLoading(true);
    adminApi
      .getUsers({ role: 'admin' })
      .then((res) => setStaff(res.data || []))
      .catch(() => setStaff([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [isSuper]);

  if (!isSuper) {
    return (
      <NoPermissionState
        title="Super-admin access required"
        body="Only super-admins may invite staff admins or edit role permissions."
      />
    );
  }

  const handleFindCandidate = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    try {
      const res = await adminApi.getUsers({ search: searchQuery.trim() });
      setSearchResults(res.data || []);
    } catch (err) {
      toast.error(err.message || 'Search failed');
    }
  };

  const openEditor = (user) => {
    setSelected(user);
    const currentTier =
      user.roles?.includes('super_admin') || user.adminSecurity?.adminTier === 'super_admin'
        ? 'super_admin'
        : 'staff_admin';
    setTier(currentTier);
    setPermissions(user.adminSecurity?.permissions || ['moderate_listings', 'resolve_disputes']);
  };

  const togglePermission = (perm) => {
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm],
    );
  };

  const handleSaveRole = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const baseRoles = (selected.roles || []).filter(
        (r) => !['admin', 'super_admin', 'staff_admin'].includes(r),
      );
      const nextRoles =
        tier === 'none'
          ? baseRoles.length
            ? baseRoles
            : ['buyer']
          : [...new Set([...baseRoles, 'admin', tier])];

      await adminApi.updateUser(selected._id, {
        isAdmin: tier !== 'none',
        roles: nextRoles,
        adminSecurity: {
          ...(selected.adminSecurity || {}),
          adminTier: tier === 'none' ? undefined : tier,
          permissions: tier === 'super_admin' ? MODERATOR_PERMISSIONS : tier === 'none' ? [] : permissions,
        },
      });
      toast.success('Staff permissions updated and audit-logged');
      setSelected(null);
      load();
    } catch (err) {
      toast.error(err.message || 'Could not update staff role');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff & permissions"
        subtitle="Manage super-admin and moderator privileges across Sabawyan Admin."
      />

      <Card className="space-y-3">
        <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">
          Promote an existing user to staff
        </h2>
        <form onSubmit={handleFindCandidate} className="flex flex-wrap gap-2">
          <div className="min-w-[220px] flex-1">
            <Input
              aria-label="Search user to promote"
              placeholder="Search user by name, email or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Button type="submit" variant="secondary">
            Find user
          </Button>
        </form>
        {searchResults.length > 0 && (
          <div className="space-y-2 border-t border-[#EDE5D4] pt-3">
            {searchResults.slice(0, 5).map((u) => (
              <div
                key={u._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#DDD6C5] bg-[#F6F1E7] px-3 py-2 text-sm"
              >
                <span>
                  <span className="font-semibold text-[#1C2230]">{u.fullName || u.username}</span>{' '}
                  <span className="text-xs text-[#4A4F5B]">({u.email || u.phone})</span>
                </span>
                <Button size="sm" variant="secondary" onClick={() => openEditor(u)}>
                  Set staff role
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : staff.length === 0 ? (
        <EmptyState title="No admin accounts found" />
      ) : (
        <Table
          rows={staff}
          columns={[
            {
              key: 'name',
              header: 'Staff member',
              render: (u) => (
                <div>
                  <p className="font-semibold text-[#1F2F5C]">{u.fullName || u.username}</p>
                  <p className="text-xs text-[#4A4F5B]">{u.email || u.phone}</p>
                </div>
              ),
            },
            {
              key: 'tier',
              header: 'Tier',
              render: (u) => {
                const superFlag =
                  u.roles?.includes('super_admin') || u.adminSecurity?.adminTier === 'super_admin';
                return (
                  <Badge tone={superFlag ? 'buy' : 'neutral'}>
                    {superFlag ? 'Super Admin' : 'Moderator'}
                  </Badge>
                );
              },
            },
            {
              key: '2fa',
              header: '2FA',
              render: (u) => (
                <Badge tone={u.adminSecurity?.twoFactorEnabled ? 'success' : 'warning'}>
                  {u.adminSecurity?.twoFactorEnabled ? 'Verified' : 'Pending setup'}
                </Badge>
              ),
            },
            {
              key: 'actions',
              header: 'Permissions',
              render: (u) => (
                <Button variant="secondary" size="sm" onClick={() => openEditor(u)}>
                  Edit permissions
                </Button>
              ),
            },
          ]}
        />
      )}

      <SidePanel
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Permissions: ${selected.fullName || selected.username}` : 'Edit permissions'}
      >
        {selected && (
          <form onSubmit={handleSaveRole} className="space-y-4">
            <Select
              label="Admin tier"
              value={tier}
              onChange={(e) => setTier(e.target.value)}
              options={[
                { value: 'staff_admin', label: 'Moderator (Staff Admin)' },
                { value: 'super_admin', label: 'Super Admin (Full access)' },
                { value: 'none', label: 'Revoke admin access' },
              ]}
            />

            {tier === 'staff_admin' && (
              <div className="space-y-2 rounded-[12px] border border-[#DDD6C5] bg-[#F6F1E7] p-4">
                <p className="text-xs font-semibold text-[#1F2F5C]">Moderator capabilities</p>
                {MODERATOR_PERMISSIONS.map((perm) => (
                  <label key={perm} className="flex min-h-[44px] items-center gap-2 text-sm text-[#1C2230]">
                    <input
                      type="checkbox"
                      checked={permissions.includes(perm)}
                      onChange={() => togglePermission(perm)}
                      className="h-4 w-4 accent-[#1F2F5C]"
                    />
                    <span className="capitalize">{perm.replace(/_/g, ' ')}</span>
                  </label>
                ))}
              </div>
            )}

            <Button type="submit" disabled={saving} className="w-full">
              {saving ? 'Saving...' : 'Save permissions'}
            </Button>
          </form>
        )}
      </SidePanel>
    </div>
  );
}
