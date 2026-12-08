import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { disputesApi } from '../../disputes/api';
import {
  Badge,
  Button,
  Card,
  CaseDetailSkeleton,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  PriceTag,
  Select,
  Stepper,
} from '../../../shared/components';
import { formatDate } from '../../../shared/utils/formatters';
import DisputeChatPanel from '../../disputes/components/DisputeChatPanel';
import MessagePartyButton from '../../disputes/components/MessagePartyButton';

const STEPS = ['Opened', 'Under review', 'Resolved'];

function stepIndex(status) {
  if (status === 'resolved') return 2;
  if (status === 'under_review') return 1;
  return 0;
}

export default function DisputeDetailPage() {
  const { id } = useParams();
  const [dispute, setDispute] = useState(null);
  const [reference, setReference] = useState(null);
  const [conversation, setConversation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [resolveOpen, setResolveOpen] = useState(false);
  const [form, setForm] = useState({
    outcome: 'deposit_returned',
    recommendedAmount: '',
    note: '',
    warningIssued: false,
    suspendUserId: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    setError('');
    disputesApi
      .getDisputeDetail(id)
      .then((res) => {
        setDispute(res.data?.dispute || res.data);
        setReference(res.data?.reference || null);
        setConversation(res.data?.conversation || null);
      })
      .catch((err) => setError(err.message || 'Dispute not found'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleResolve = async (e) => {
    e.preventDefault();
    if (!form.note.trim()) {
      return toast.error('An audit resolution note is required');
    }
    setSubmitting(true);
    try {
      await disputesApi.resolveDispute(id, {
        outcome: form.outcome,
        recommendedAmount: Number(form.recommendedAmount) || 0,
        note: form.note.trim(),
        warningIssued: form.warningIssued,
        ...(form.suspendUserId && { suspendUserId: form.suspendUserId }),
      });
      toast.success('Dispute resolved and audit-logged');
      setResolveOpen(false);
      load();
    } catch (err) {
      toast.error(err.message || 'Could not resolve dispute');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <CaseDetailSkeleton />;
  if (error || !dispute) {
    return (
      <EmptyState
        title="Dispute not found"
        body={error}
        action={
          <Link
            to="/admin/disputes"
            className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#DDD6C5] bg-white px-4 text-sm font-semibold text-[#1C2230]"
          >
            Back to disputes
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Case #${dispute.disputeNumber || dispute._id.slice(-6)}`}
        subtitle={`Opened ${formatDate(dispute.createdAt)} | Reference: ${dispute.refType?.replace('_', ' ')}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge status={dispute.status} />
            {dispute.status !== 'resolved' && (
              <Button onClick={() => setResolveOpen(true)}>Resolve dispute</Button>
            )}
          </div>
        }
      />

      <Stepper steps={STEPS} currentIndex={stepIndex(dispute.status)} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card className="space-y-3">
            <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Claim & parties</h2>
            <p className="text-sm text-[#1C2230] whitespace-pre-wrap">{dispute.reason}</p>
            <div className="grid gap-3 border-t border-[#EDE5D4] pt-3 text-xs text-[#4A4F5B] sm:grid-cols-2">
              <div className="flex items-start justify-between gap-2 rounded-[8px] bg-[#FBF9F5] p-2.5">
                <div className="min-w-0">
                  <p className="font-semibold text-[#1C2230]">Opened by</p>
                  <p className="truncate">{dispute.openedBy?.fullName || dispute.openedBy?.username}</p>
                  <p className="truncate">{dispute.openedBy?.phone || dispute.openedBy?.email || '[CONTACT]'}</p>
                </div>
                <MessagePartyButton targetUser={dispute.openedBy} dispute={dispute} />
              </div>
              <div className="flex items-start justify-between gap-2 rounded-[8px] bg-[#FBF9F5] p-2.5">
                <div className="min-w-0">
                  <p className="font-semibold text-[#1C2230]">Against</p>
                  <p className="truncate">{dispute.againstUser?.fullName || dispute.againstUser?.username}</p>
                  <p className="truncate">{dispute.againstUser?.phone || dispute.againstUser?.email || '[CONTACT]'}</p>
                </div>
                <MessagePartyButton targetUser={dispute.againstUser} dispute={dispute} />
              </div>
            </div>
          </Card>

          <DisputeChatPanel conversation={conversation} dispute={dispute} />

          <Card className="space-y-4">
            <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">
              Submitted evidence ({dispute.evidence?.length || 0})
            </h2>
            {!dispute.evidence?.length ? (
              <p className="text-sm text-[#4A4F5B]">No evidence submitted by either party yet.</p>
            ) : (
              <div className="space-y-3">
                {dispute.evidence.map((ev, idx) => (
                  <div key={ev._id || idx} className="rounded-[12px] border border-[#DDD6C5] bg-[#F6F1E7] p-4 space-y-2">
                    <div className="flex justify-between text-xs text-[#4A4F5B]">
                      <span>Entry #{idx + 1}</span>
                      <span>{formatDate(ev.submittedAt || dispute.createdAt)}</span>
                    </div>
                    {ev.note && <p className="text-sm text-[#1C2230]">{ev.note}</p>}
                    {ev.files?.length > 0 && (
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {ev.files.map((src, i) => (
                          <a
                            key={i}
                            href={src}
                            target="_blank"
                            rel="noreferrer"
                            className="block overflow-hidden rounded-[8px] border border-[#DDD6C5] bg-white aspect-square"
                          >
                            <img src={src} alt={`Evidence ${i + 1}`} className="h-full w-full object-cover" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          {dispute.status === 'resolved' && dispute.resolution && (
            <Card className="border-[#2F7D6D] space-y-2">
              <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Recorded outcome</h2>
              <p className="text-sm font-semibold text-[#1C2230]">
                {String(dispute.resolution.outcome || '').replace(/_/g, ' ')}
              </p>
              {Number(dispute.resolution.recommendedAmount) > 0 && (
                <PriceTag amount={dispute.resolution.recommendedAmount} />
              )}
              {dispute.resolution.note && (
                <p className="text-sm text-[#4A4F5B]">{dispute.resolution.note}</p>
              )}
              <div className="flex flex-wrap gap-2 text-xs">
                {dispute.resolution.warningIssued && <Badge tone="warning">Warning issued</Badge>}
                {dispute.resolution.userSuspended && <Badge tone="danger">User suspended</Badge>}
              </div>
            </Card>
          )}
        </div>

        <aside className="space-y-4">
          <Card className="space-y-3">
            <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Transaction snapshot</h2>
            {reference ? (
              <div className="space-y-2 text-xs text-[#4A4F5B]">
                <p>
                  Ref ID:{' '}
                  <span className="font-semibold text-[#1C2230]">
                    #{reference.orderNumber || reference.bookingNumber || reference.requestNumber || reference._id?.slice(-6)}
                  </span>
                </p>
                <div className="flex items-center gap-2">
                  <span>Status:</span>
                  <Badge status={reference.status} />
                </div>
                {(reference.total || reference.rentalFee || reference.quote?.total) && (
                  <PriceTag amount={reference.total || reference.rentalFee || reference.quote?.total} />
                )}
              </div>
            ) : (
              <p className="text-xs text-[#4A4F5B]">No linked transaction snapshot.</p>
            )}
            <p className="text-xs text-[#4A4F5B]">
              Note: SabawyanShop records non-custodial resolutions and deposit recommendations; settlement happens directly between parties.
            </p>
          </Card>
        </aside>
      </div>

      <Modal
        open={resolveOpen}
        onClose={() => setResolveOpen(false)}
        title="Resolve dispute"
        footer={
          <>
            <Button variant="secondary" onClick={() => setResolveOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="resolve-dispute-form" disabled={submitting}>
              {submitting ? 'Saving...' : 'Confirm resolution'}
            </Button>
          </>
        }
      >
        <form id="resolve-dispute-form" onSubmit={handleResolve} className="space-y-4">
          <Select
            label="Recommended outcome"
            value={form.outcome}
            onChange={(e) => setForm((f) => ({ ...f, outcome: e.target.value }))}
            options={[
              { value: 'deposit_returned', label: 'Return full deposit' },
              { value: 'deposit_kept', label: 'Keep full deposit' },
              { value: 'partial_split', label: 'Partial split / settlement' },
              { value: 'full_refund_recommended', label: 'Full refund recommended' },
              { value: 'no_action', label: 'No action / dismissed' },
            ]}
          />
          <Input
            label="Recommended amount (ETB, optional)"
            type="number"
            min="0"
            placeholder="[ETB AMOUNT]"
            value={form.recommendedAmount}
            onChange={(e) => setForm((f) => ({ ...f, recommendedAmount: e.target.value }))}
          />
          <Select
            label="Suspend account (optional)"
            value={form.suspendUserId}
            onChange={(e) => setForm((f) => ({ ...f, suspendUserId: e.target.value }))}
            options={[
              { value: '', label: 'Do not suspend any party' },
              ...(dispute.againstUser?._id
                ? [
                    {
                      value: dispute.againstUser._id,
                      label: `Suspend ${dispute.againstUser.fullName || dispute.againstUser.username}`,
                    },
                  ]
                : []),
              ...(dispute.openedBy?._id
                ? [
                    {
                      value: dispute.openedBy._id,
                      label: `Suspend ${dispute.openedBy.fullName || dispute.openedBy.username}`,
                    },
                  ]
                : []),
            ]}
          />
          <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#1C2230]">
            <input
              type="checkbox"
              checked={form.warningIssued}
              onChange={(e) => setForm((f) => ({ ...f, warningIssued: e.target.checked }))}
              className="h-4 w-4 accent-[#1F2F5C]"
            />
            Issue formal warning to counterparty
          </label>
          <Input
            label="Resolution & audit note"
            as="textarea"
            rows={3}
            placeholder="Summarize evidence reviewed and decision rationale..."
            value={form.note}
            onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
            required
          />
        </form>
      </Modal>
    </div>
  );
}
