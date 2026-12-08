import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { disputesApi } from '../api';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ImageUploader,
  Input,
  Modal,
  PageHeader,
  Select,
  TableSkeleton,
} from '../../../shared/components';
import { formatDate } from '../../../shared/utils/formatters';

const CATEGORY_OPTIONS = [
  { value: 'not_received', label: 'Item not received' },
  { value: 'wrong_item', label: 'Wrong or mismatched item' },
  { value: 'damage', label: 'Damage or condition issue' },
  { value: 'late_return', label: 'Late return' },
  { value: 'unreturned', label: 'Unreturned rental item' },
  { value: 'deposit', label: 'Deposit dispute' },
  { value: 'poor_fit', label: 'Custom order fit issue' },
  { value: 'wrong_fabric', label: 'Wrong fabric or border' },
  { value: 'missed_deadline', label: 'Missed custom deadline' },
  { value: 'other', label: 'Other' },
];

export default function MyDisputesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [disputes, setDisputes] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [openModal, setOpenModal] = useState(Boolean(searchParams.get('refId')));
  const [form, setForm] = useState({
    refType: searchParams.get('refType') || 'order',
    refId: searchParams.get('refId') || '',
    category: 'not_received',
    reason: '',
    note: '',
    evidenceFiles: [],
  });
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    setError('');
    disputesApi
      .getDisputes({ ...(status && { status }) })
      .then((res) => setDisputes(res.data || []))
      .catch((err) => {
        setDisputes([]);
        setError(err.message || 'Could not load disputes');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [status]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.refId.trim() || form.reason.trim().length < 5) {
      return toast.error('Reference ID and a detailed reason (at least 5 characters) are required');
    }
    setSubmitting(true);
    try {
      await disputesApi.openDispute(form);
      toast.success('Dispute opened');
      setOpenModal(false);
      setSearchParams({});
      setForm({
        refType: 'order',
        refId: '',
        category: 'not_received',
        reason: '',
        note: '',
        evidenceFiles: [],
      });
      load();
    } catch (err) {
      toast.error(err.message || 'Could not open dispute');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="My disputes"
        subtitle="Track open disputes, submit evidence, and review admin resolution decisions."
        actions={
          <div className="flex flex-wrap gap-2">
            <Select
              aria-label="Filter disputes by status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={[
                { value: '', label: 'All statuses' },
                { value: 'open', label: 'Open' },
                { value: 'under_review', label: 'Under review' },
                { value: 'resolved', label: 'Resolved' },
              ]}
            />
            <Button onClick={() => setOpenModal(true)}>Open dispute</Button>
          </div>
        }
      />

      {error && (
        <Card className="border-[#B3433F] text-sm text-[#B3433F]">
          {error}
        </Card>
      )}

      {loading ? (
        <TableSkeleton rows={4} />
      ) : disputes.length === 0 ? (
        <EmptyState
          title="No disputes yet"
          body="If an order, rental, or custom request has a problem you could not resolve in chat, you can open a dispute here."
          action={<Button onClick={() => setOpenModal(true)}>Open a dispute</Button>}
        />
      ) : (
        <div className="space-y-3">
          {disputes.map((d) => (
            <Card key={d._id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-heading font-semibold text-[#1F2F5C]">
                    #{d.disputeNumber || d._id.slice(-6)}
                  </span>
                  <Badge status={d.status} />
                  <Badge tone="neutral">{String(d.refType || '').replace('_', ' ')}</Badge>
                  <Badge tone="warning">{String(d.category || 'other').replace('_', ' ')}</Badge>
                </div>
                <p className="text-sm text-[#1C2230] line-clamp-2">{d.reason}</p>
                <p className="text-xs text-[#4A4F5B]">
                  Opened {formatDate(d.createdAt)} | Parties: {d.openedBy?.fullName || d.openedBy?.username || '[USER]'} vs{' '}
                  {d.againstUser?.fullName || d.againstUser?.username || '[COUNTERPARTY]'}
                </p>
              </div>
              <Link
                to={`/account/disputes/${d._id}`}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-[8px] border border-[#DDD6C5] bg-white px-4 text-xs font-semibold text-[#1C2230] hover:bg-[#EDE5D4]"
              >
                View case
              </Link>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={openModal}
        onClose={() => setOpenModal(false)}
        title="Open a dispute"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpenModal(false)}>
              Cancel
            </Button>
            <Button type="submit" form="open-dispute-form" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit dispute'}
            </Button>
          </>
        }
      >
        <form id="open-dispute-form" onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Transaction type"
              value={form.refType}
              onChange={(e) => setForm((f) => ({ ...f, refType: e.target.value }))}
              options={[
                { value: 'order', label: 'Purchase order' },
                { value: 'booking', label: 'Rental booking' },
                { value: 'custom_request', label: 'Custom order' },
              ]}
            />
            <Input
              label="Transaction ID"
              placeholder="[ORDER OR BOOKING ID]"
              value={form.refId}
              onChange={(e) => setForm((f) => ({ ...f, refId: e.target.value }))}
              required
            />
          </div>

          <Select
            label="Issue category"
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            options={CATEGORY_OPTIONS}
          />

          <Input
            label="Reason"
            as="textarea"
            rows={3}
            placeholder="Describe what went wrong and what resolution you are asking for..."
            value={form.reason}
            onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
            required
          />

          <Input
            label="Additional note (optional)"
            placeholder="Timeline or handover context..."
            value={form.note}
            onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
          />

          <ImageUploader
            label="Evidence photos or screenshots"
            images={form.evidenceFiles}
            onChange={(next) =>
              setForm((f) => ({
                ...f,
                evidenceFiles: typeof next === 'function' ? next(f.evidenceFiles) : next,
              }))
            }
            max={6}
            hint="Attach handover photos, receipts, or damaged-item photos."
          />
        </form>
      </Modal>
    </div>
  );
}
