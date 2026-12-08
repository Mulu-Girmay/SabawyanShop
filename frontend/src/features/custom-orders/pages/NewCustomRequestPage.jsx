import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { customOrdersApi } from '../api';
import { accountApi } from '../../account/api';
import {
  Button,
  Card,
  ImageUploader,
  Input,
  PageHeader,
  Select,
  Stepper,
} from '../../../shared/components';

const WIZARD_STEPS = ['Design brief', 'Measurements', 'Submit'];

export default function NewCustomRequestPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [measurements, setMeasurements] = useState([]);
  const [referenceImages, setReferenceImages] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    sellerId: params.get('sellerId') || '',
    sourceListingId: params.get('listingId') || '',
    garmentType: '',
    cultureOrStyle: '',
    fabricPreferences: '',
    colorPreferences: '',
    occasion: '',
    eventDate: '',
    budgetMin: '',
    budgetMax: '',
    notes: '',
    measurementsId: '',
    inPersonMeasurement: false,
  });

  useEffect(() => {
    accountApi.getMeasurements().then((res) => setMeasurements(res.data || [])).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.sellerId) {
      return toast.error('Select a seller from a listing or seller shop first (sellerId required)');
    }
    setSubmitting(true);
    try {
      const res = await customOrdersApi.createRequest({
        sellerId: form.sellerId,
        sourceListingId: form.sourceListingId || null,
        brief: {
          garmentType: form.garmentType,
          cultureOrStyle: form.cultureOrStyle,
          referenceImages,
          fabricPreferences: form.fabricPreferences,
          colorPreferences: form.colorPreferences,
          occasion: form.occasion,
          eventDate: form.eventDate || undefined,
          budgetRange: {
            min: Number(form.budgetMin) || undefined,
            max: Number(form.budgetMax) || undefined,
            currency: 'ETB',
          },
          notes: form.notes,
        },
        measurementsId: form.inPersonMeasurement ? null : form.measurementsId || null,
        inPersonMeasurement: form.inPersonMeasurement,
      });
      toast.success('Custom design brief submitted');
      navigate(`/account/custom/${res.data._id}`);
    } catch (err) {
      toast.error(err.message || 'Could not submit request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="New custom design request"
        subtitle="Share your brief, reference photos, event date, and measurements."
      />

      <Stepper steps={WIZARD_STEPS} currentIndex={step} />

      <form onSubmit={handleSubmit} className="space-y-6 pb-20">
        {step === 0 && (
          <Card className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Seller ID"
                required
                value={form.sellerId}
                onChange={(e) => setForm({ ...form, sellerId: e.target.value })}
                hint="Prefilled when opened from a listing or seller shop"
              />
              <Input
                label="Garment type"
                required
                placeholder="Wedding habesha kemis, Kaba, Tilf..."
                value={form.garmentType}
                onChange={(e) => setForm({ ...form, garmentType: e.target.value })}
              />
              <Input
                label="Culture or style reference"
                value={form.cultureOrStyle}
                onChange={(e) => setForm({ ...form, cultureOrStyle: e.target.value })}
              />
              <Input
                label="Occasion"
                value={form.occasion}
                onChange={(e) => setForm({ ...form, occasion: e.target.value })}
                placeholder="Wedding, Timket, Graduation"
              />
              <Input
                label="Fabric preferences"
                value={form.fabricPreferences}
                onChange={(e) => setForm({ ...form, fabricPreferences: e.target.value })}
                placeholder="Shemma cotton, silk border..."
              />
              <Input
                label="Color preferences"
                value={form.colorPreferences}
                onChange={(e) => setForm({ ...form, colorPreferences: e.target.value })}
              />
              <Input
                label="Event date"
                type="date"
                value={form.eventDate}
                onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Budget min (ETB)"
                  type="number"
                  value={form.budgetMin}
                  onChange={(e) => setForm({ ...form, budgetMin: e.target.value })}
                />
                <Input
                  label="Budget max (ETB)"
                  type="number"
                  value={form.budgetMax}
                  onChange={(e) => setForm({ ...form, budgetMax: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label htmlFor="cr-notes" className="mb-1.5 block text-xs font-semibold">Design notes</label>
              <textarea
                id="cr-notes"
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full rounded-[8px] border border-[#DDD6C5] bg-white p-3 text-sm"
              />
            </div>

            <ImageUploader label="Reference images" images={referenceImages} onChange={setReferenceImages} max={6} />
          </Card>
        )}

        {step === 1 && (
          <Card className="space-y-4">
            <label className="flex min-h-[44px] items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={form.inPersonMeasurement}
                onChange={(e) => setForm({ ...form, inPersonMeasurement: e.target.checked })}
                className="h-5 w-5"
              />
              Be measured in person by the tailor
            </label>

            {!form.inPersonMeasurement && (
              <Select
                label="Select saved measurement profile"
                value={form.measurementsId}
                onChange={(e) => setForm({ ...form, measurementsId: e.target.value })}
              >
                <option value="">Choose saved profile (manage in Profile &gt; Measurements)</option>
                {measurements.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.label} ({m.unit})
                  </option>
                ))}
              </Select>
            )}
          </Card>
        )}

        {step === 2 && (
          <Card className="space-y-2 text-sm">
            <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Review brief</h2>
            <p><strong>Garment:</strong> {form.garmentType || '—'}</p>
            <p><strong>Culture / style:</strong> {form.cultureOrStyle || '—'}</p>
            <p><strong>Event date:</strong> {form.eventDate || '—'}</p>
            <p><strong>Reference images:</strong> {referenceImages.length}</p>
          </Card>
        )}

        <div className="sticky bottom-4 flex justify-between rounded-[12px] border border-[#DDD6C5] bg-white p-4">
          <Button variant="outline" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
            Back
          </Button>
          {step < 2 ? (
            <Button onClick={() => setStep((s) => Math.min(2, s + 1))}>Next step</Button>
          ) : (
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Send custom request'}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
