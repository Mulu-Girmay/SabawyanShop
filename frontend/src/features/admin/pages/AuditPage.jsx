import { useEffect, useState } from 'react';
import { adminApi } from '../api';
import {
  Badge,
  Button,
  EmptyState,
  Input,
  PageHeader,
  Select,
  SidePanel,
  Table,
  TableSkeleton,
} from '../../../shared/components';
import { formatDate } from '../../../shared/utils/formatters';

export default function AuditPage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [entityType, setEntityType] = useState('');
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    adminApi
      .getAuditLogs({
        page,
        limit: 25,
        ...(entityType && { entityType }),
        ...(action.trim() && { action: action.trim() }),
      })
      .then((res) => {
        setLogs(res.data || []);
        setPagination(res.pagination || { page: 1, pages: 1, total: (res.data || []).length });
      })
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [page, entityType]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Audit log"
        subtitle="Immutable record of sensitive admin actions, moderation decisions, and status interventions."
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          load();
        }}
        className="flex flex-wrap gap-3"
      >
        <div className="min-w-[200px] flex-1">
          <Input
            aria-label="Filter by action key"
            placeholder="Action (e.g. dispute_resolved, admin_user_updated)..."
            value={action}
            onChange={(e) => setAction(e.target.value)}
          />
        </div>
        <Select
          aria-label="Filter by entity type"
          value={entityType}
          onChange={(e) => {
            setEntityType(e.target.value);
            setPage(1);
          }}
          options={[
            { value: '', label: 'All entity types' },
            { value: 'User', label: 'User' },
            { value: 'Product', label: 'Listing' },
            { value: 'Order', label: 'Order' },
            { value: 'Booking', label: 'Booking' },
            { value: 'CustomRequest', label: 'Custom request' },
            { value: 'Dispute', label: 'Dispute' },
            { value: 'Review', label: 'Review' },
            { value: 'Setting', label: 'Setting' },
          ]}
        />
        <Button type="submit" variant="secondary">
          Filter
        </Button>
      </form>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : logs.length === 0 ? (
        <EmptyState title="No audit log entries" body="No administrative events matched your filter." />
      ) : (
        <>
          <Table
            rows={logs}
            columns={[
              {
                key: 'createdAt',
                header: 'Time',
                render: (l) => <span className="text-xs text-[#4A4F5B]">{formatDate(l.createdAt)}</span>,
              },
              {
                key: 'actor',
                header: 'Actor',
                render: (l) => (
                  <div>
                    <p className="text-sm font-medium text-[#1C2230]">
                      {l.actor?.fullName || l.actor?.username || '[ADMIN]'}
                    </p>
                    <p className="text-xs text-[#4A4F5B]">{l.actorRole || 'admin'}</p>
                  </div>
                ),
              },
              {
                key: 'action',
                header: 'Action',
                render: (l) => <Badge tone="buy">{String(l.action || '').replace(/_/g, ' ')}</Badge>,
              },
              {
                key: 'entity',
                header: 'Target',
                render: (l) => (
                  <span className="text-xs text-[#1C2230]">
                    {l.entityType} {l.entityId ? `#${String(l.entityId).slice(-6)}` : ''}
                  </span>
                ),
              },
              {
                key: 'inspect',
                header: 'Details',
                render: (l) => (
                  <Button variant="secondary" size="sm" onClick={() => setSelected(l)}>
                    Inspect
                  </Button>
                ),
              },
            ]}
          />

          {pagination.pages > 1 && (
            <div className="flex items-center justify-between text-xs text-[#4A4F5B]">
              <span>
                Page {pagination.page} of {pagination.pages} ({pagination.total} entries)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= pagination.pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <SidePanel
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Audit event: ${selected.action}` : 'Audit event'}
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="space-y-1 text-sm">
              <p>
                <span className="font-semibold text-[#1C2230]">Actor:</span>{' '}
                {selected.actor?.fullName || selected.actor?.email || selected.actor?._id || '[ADMIN]'}
              </p>
              <p>
                <span className="font-semibold text-[#1C2230]">Target:</span>{' '}
                {selected.entityType} ({selected.entityId || 'N/A'})
              </p>
              <p>
                <span className="font-semibold text-[#1C2230]">Timestamp:</span>{' '}
                {formatDate(selected.createdAt)}
              </p>
              {selected.note && (
                <p>
                  <span className="font-semibold text-[#1C2230]">Note:</span> {selected.note}
                </p>
              )}
            </div>

            {selected.before !== undefined && (
              <div>
                <p className="mb-1 font-semibold text-[#4A4F5B]">Before</p>
                <pre className="overflow-x-auto rounded-[8px] border border-[#DDD6C5] bg-[#F6F1E7] p-3 text-[11px]">
                  {JSON.stringify(selected.before, null, 2)}
                </pre>
              </div>
            )}

            {selected.after !== undefined && (
              <div>
                <p className="mb-1 font-semibold text-[#4A4F5B]">After</p>
                <pre className="overflow-x-auto rounded-[8px] border border-[#DDD6C5] bg-[#F6F1E7] p-3 text-[11px]">
                  {JSON.stringify(selected.after, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </SidePanel>
    </div>
  );
}
