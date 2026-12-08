import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { disputesApi } from '../api';
import { isApprovedSellerUser } from '../../../shared/utils/authRedirect';
import {
  Badge,
  Button,
  Card,
  CaseDetailSkeleton,
  EmptyState,
  ImageUploader,
  Input,
  NoPermissionState,
  PageHeader,
  PriceTag,
  Stepper,
} from '../../../shared/components';
import { formatDate } from '../../../shared/utils/formatters';
import DisputeChatPanel from '../components/DisputeChatPanel';
import MessagePartyButton from '../components/MessagePartyButton';

const DISPUTE_STEPS = ['Opened', 'Evidence & review', 'Resolved'];

function stepIndexFromStatus(status) {
  if (status === 'resolved') return 2;
  if (status === 'under_review') return 1;
  return 0;
}

export default function DisputeDetailPage() {
  const { id } = useParams();
  const user = useSelector((s) => s.auth.user);
  const roleBase = isApprovedSellerUser(user) ? '/seller' : '/account';
  const [dispute, setDispute] = useState(null);
  const [reference, setReference] = useState(null);
  const [conversation, setConversation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [forbidden, setForbidden] = useState(false);

  const [note, setNote] = useState('');
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    setError('');
    setForbidden(false);
    disputesApi
      .getDisputeDetail(id)
      .then((res) => {
        setDispute(res.data?.dispute || res.data);
        setReference(res.data?.reference || null);
        setConversation(res.data?.conversation || null);
      })
      .catch((err) => {
        if (err.status === 403) setForbidden(true);
        else setError(err.message || 'Dispute not found');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleSubmitEvidence = async (e) => {
    e.preventDefault();
    if (!note.trim() && files.length === 0) {
      return toast.error('Add a note or upload at least one evidence image');
    }
    setSubmitting(true);
    try {
      await disputesApi.addEvidence(id, { files, note });
      toast.success('Evidence added to dispute');
      setNote('');
      setFiles([]);
      load();
    } catch (err) {
      toast.error(err.message || 'Could not submit evidence');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <CaseDetailSkeleton />;
  if (forbidden) return <NoPermissionState />;
  if (error || !dispute) {
    return (
      <EmptyState
        title="Dispute unavailable"
        body={error || 'This dispute could not be found.'}
        action={
          <Link
            to={`${roleBase}/disputes`}
            className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#DDD6C5] bg-white px-4 text-sm font-semibold text-[#1C2230]"
          >
            Back to disputes
          </Link>
        }
      />
    );
  }

  const refPath =
    dispute.refType === 'order'
      ? `${roleBase}/orders/${dispute.refId}`
      : dispute.refType === 'booking'
        ? `${roleBase}/rentals/${dispute.refId}`
        : `${roleBase}/custom/${dispute.refId}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Dispute #${dispute.disputeNumber || dispute._id.slice(-6)}`}
        subtitle={`Opened ${formatDate(dispute.createdAt)} | Category: ${String(dispute.category || 'other').replace('_', ' ')}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge status={dispute.status} />
            <Link
              to={`${roleBase}/disputes`}
              className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#DDD6C5] bg-white px-3 text-xs font-semibold text-[#1C2230]"
            >
              All disputes
            </Link>
          </div>
        }
      />

      <Stepper steps={DISPUTE_STEPS} currentIndex={stepIndexFromStatus(dispute.status)} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card className="space-y-3">
            <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Dispute statement</h2>
            <p className="text-sm text-[#1C2230] whitespace-pre-wrap">{dispute.reason}</p>
            <div className="grid gap-2 border-t border-[#EDE5D4] pt-3 text-xs text-[#4A4F5B] sm:grid-cols-2">
              <div className="flex items-center justify-between gap-2 rounded-[8px] bg-[#FBF9F5] p-2.5">
                <p className="min-w-0 truncate">
                  Opened by:{' '}
                  <span className="font-semibold text-[#1C2230]">
                    {dispute.openedBy?.fullName || dispute.openedBy?.username || '[USER]'}
                  </span>
                </p>
                <MessagePartyButton targetUser={dispute.openedBy} dispute={dispute} />
              </div>
              <div className="flex items-center justify-between gap-2 rounded-[8px] bg-[#FBF9F5] p-2.5">
                <p className="min-w-0 truncate">
                  Against:{' '}
                  <span className="font-semibold text-[#1C2230]">
                    {dispute.againstUser?.fullName || dispute.againstUser?.username || '[COUNTERPARTY]'}
                  </span>
                </p>
                <MessagePartyButton targetUser={dispute.againstUser} dispute={dispute} />
              </div>
            </div>
          </Card>

          <DisputeChatPanel conversation={conversation} dispute={dispute} />

          <Card className="space-y-4">
            <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">
              Evidence log ({dispute.evidence?.length || 0})
            </h2>
            {!dispute.evidence?.length ? (
              <p className="text-sm text-[#4A4F5B]">No evidence submissions recorded yet.</p>
            ) : (
              <div className="space-y-4">
                {dispute.evidence.map((ev, idx) => (
                  <div key={ev._id || idx} className="rounded-[12px] border border-[#DDD6C5] bg-[#F6F1E7] p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A4F5B]">
                      <span>Submission #{idx + 1}</span>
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

            {dispute.status !== 'resolved' && (
              <form onSubmit={handleSubmitEvidence} className="space-y-3 border-t border-[#DDD6C5] pt-4">
                <h3 className="text-sm font-semibold text-[#1C2230]">Add evidence</h3>
                <Input
                  label="Explanation note"
                  as="textarea"
                  rows={2}
                  placeholder="Explain what the photos or receipts show..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                <ImageUploader
                  label="Evidence files"
                  images={files}
                  onChange={setFiles}
                  max={6}
                />
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Uploading...' : 'Submit evidence'}
                </Button>
              </form>
            )}
          </Card>

          {dispute.status === 'resolved' && dispute.resolution && (
            <Card className="border-[#2F7D6D] space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Admin resolution</h2>
                <Badge status="resolved" />
              </div>
              <p className="text-sm font-medium text-[#1C2230]">
                Outcome: {String(dispute.resolution.outcome || 'no_action').replace(/_/g, ' ')}
              </p>
              {Number(dispute.resolution.recommendedAmount) > 0 && (
                <div className="flex items-center gap-2 text-sm text-[#1C2230]">
                  <span>Recommended settlement / deposit amount:</span>
                  <PriceTag amount={dispute.resolution.recommendedAmount} />
                </div>
              )}
              {dispute.resolution.note && (
                <p className="text-sm text-[#4A4F5B]">{dispute.resolution.note}</p>
              )}
              <p className="text-xs text-[#4A4F5B]">
                Resolved {formatDate(dispute.resolution.resolvedAt)} — SabawyanShop records resolution outcomes; parties settle funds directly.
              </p>
            </Card>
          )}
        </div>

        <aside className="space-y-4">
          <Card className="space-y-3">
            <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Linked transaction</h2>
            <p className="text-xs text-[#4A4F5B]">
              Type: <span className="font-semibold text-[#1C2230]">{dispute.refType?.replace('_', ' ')}</span>
            </p>
            {reference ? (
              <div className="space-y-2 text-xs text-[#4A4F5B]">
                <p>
                  Number:{' '}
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
              <p className="text-xs text-[#4A4F5B]">Reference summary unavailable.</p>
            )}
            <Link
              to={refPath}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[8px] border border-[#DDD6C5] bg-white px-3 text-xs font-semibold text-[#1F2F5C] hover:bg-[#EDE5D4]"
            >
              Open linked transaction
            </Link>
          </Card>
        </aside>
      </div>
    </div>
  );
}
