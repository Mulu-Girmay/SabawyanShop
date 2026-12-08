import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { catalogApi } from '../../catalog/api';
import { sellerApi } from '../api';
import {
  Button,
  Calendar,
  Card,
  BookingCalendarSkeleton,
  Input,
  PageHeader,
} from '../../../shared/components';

export default function AvailabilityPage() {
  const { id } = useParams();
  const [availability, setAvailability] = useState({ blockedRanges: [], bookedRanges: [], bufferDays: 0 });
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    catalogApi
      .getListingAvailability(id)
      .then((res) => setAvailability(res.data || { blockedRanges: [], bookedRanges: [] }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleDateClick = (dayKey) => {
    if (!startDate || (startDate && endDate)) {
      setStartDate(dayKey);
      setEndDate('');
    } else if (dayKey < startDate) {
      setStartDate(dayKey);
    } else {
      setEndDate(dayKey);
    }
  };

  const handleBlock = async (e) => {
    e.preventDefault();
    try {
      await sellerApi.blockDates(id, { startDate, endDate, reason: 'seller_block', note });
      toast.success('Dates blocked');
      setStartDate('');
      setEndDate('');
      setNote('');
      load();
    } catch (err) {
      toast.error(err.message || 'Could not block dates');
    }
  };

  const handleUnblock = async (blockId) => {
    try {
      await sellerApi.unblockDates(id, blockId);
      toast.success('Block removed');
      load();
    } catch (err) {
      toast.error(err.message || 'Could not remove block');
    }
  };

  if (loading) return <BookingCalendarSkeleton />;

  const manualBlocks = (availability.blockedRanges || []).filter((b) => !b.bookingId);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Availability calendar"
        subtitle={`Block personal-use dates. Buffer between bookings: ${availability.bufferDays || 0} day(s).`}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Calendar
          bookedRanges={availability.bookedRanges || []}
          blockedRanges={availability.blockedRanges || []}
          selectedStart={startDate}
          selectedEnd={endDate}
          onSelectDate={handleDateClick}
        />

        <div className="space-y-4">
          <Card>
            <form onSubmit={handleBlock} className="space-y-3">
              <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Block dates</h2>
              <Input label="Start date" type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              <Input label="End date" type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              <Input label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Personal use, repair..." />
              <Button type="submit" className="w-full">Block selected dates</Button>
            </form>
          </Card>

          <Card className="space-y-3">
            <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Manual blocks</h2>
            {manualBlocks.length === 0 ? (
              <p className="text-xs text-[#4A4F5B]">No manual date blocks.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {manualBlocks.map((b) => (
                  <div key={b._id} className="flex items-center justify-between rounded-[8px] border border-[#EDE5D4] p-2.5">
                    <div>
                      <p className="font-semibold">
                        {new Date(b.startDate).toLocaleDateString()} – {new Date(b.endDate).toLocaleDateString()}
                      </p>
                      {b.note && <p className="text-[#4A4F5B]">{b.note}</p>}
                    </div>
                    <Button variant="outline" onClick={() => handleUnblock(b._id)}>Unblock</Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
