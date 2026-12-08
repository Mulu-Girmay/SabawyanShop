import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../api';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Select,
  SidePanel,
  Table,
  TableSkeleton,
} from '../../../shared/components';

export default function ListingsPage() {
  const [listings, setListings] = useState([]);
  const [filterStatus, setFilterStatus] = useState('pending_review');
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    adminApi
      .getListings({ ...(filterStatus && { moderationStatus: filterStatus }) })
      .then((res) => setListings(res.data || []))
      .catch(() => setListings([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [filterStatus]);

  const handleModerate = async (updates) => {
    try {
      await adminApi.moderateListing(selected._id, { ...updates, note });
      toast.success('Listing updated');
      setSelected(null);
      setNote('');
      load();
    } catch (err) {
      toast.error(err.message || 'Moderation failed');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Listings moderation"
        subtitle="Approve, reject, or flag sacred/heritage restricted items."
        actions={
          <Select
            aria-label="Moderation status"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            options={[
              { value: 'pending_review', label: 'Pending review' },
              { value: 'approved', label: 'Approved' },
              { value: 'rejected', label: 'Rejected' },
              { value: '', label: 'All listings' },
            ]}
          />
        }
      />

      {loading ? (
        <TableSkeleton rows={5} />
      ) : listings.length === 0 ? (
        <EmptyState title="No listings in this queue" />
      ) : (
        <Table
          rows={listings}
          columns={[
            {
              key: 'title',
              label: 'Listing',
              render: (l) => (
                <div>
                  <p className="font-semibold">{l.title}</p>
                  <p className="text-xs text-[#4A4F5B]">{l.seller?.sellerProfile?.shopName || l.seller?.fullName}</p>
                </div>
              ),
            },
            {
              key: 'flags',
              label: 'Flags',
              render: (l) => (
                <div className="flex flex-wrap gap-1">
                  {l.restricted && <Badge tone="warning">Restricted</Badge>}
                  {l.heritageExportBlocked && <Badge tone="danger">Export blocked</Badge>}
                </div>
              ),
            },
            {
              key: 'status',
              label: 'Status',
              render: (l) => <Badge status={l.moderationStatus} />,
            },
            {
              key: 'action',
              label: 'Review',
              render: (l) => <Button onClick={() => setSelected(l)}>Inspect</Button>,
            },
          ]}
        />
      )}

      <SidePanel
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || 'Listing review'}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <Card className="space-y-1 bg-[#F6F1E7]">
              <p><strong>Mode:</strong> {selected.mode}</p>
              <p><strong>Item age (years):</strong> {selected.itemAgeYears ?? 0}</p>
              <p><strong>Cultures:</strong> {(selected.cultures || []).join(', ') || '—'}</p>
              <p className="pt-2 text-xs text-[#4A4F5B]">{selected.description}</p>
            </Card>

            <Input label="Moderation note" value={note} onChange={(e) => setNote(e.target.value)} />

            <div className="flex flex-wrap gap-2">
              <Button variant="success" onClick={() => handleModerate({ moderationStatus: 'approved' })}>
                Approve
              </Button>
              <Button variant="danger" onClick={() => handleModerate({ moderationStatus: 'rejected' })}>
                Reject
              </Button>
              <Button
                variant="ochre"
                onClick={() =>
                  handleModerate({
                    restricted: !selected.restricted,
                    heritageExportBlocked: !selected.restricted,
                  })
                }
              >
                {selected.restricted ? 'Clear restricted flag' : 'Flag heritage restricted'}
              </Button>
            </div>
          </div>
        )}
      </SidePanel>
    </div>
  );
}
