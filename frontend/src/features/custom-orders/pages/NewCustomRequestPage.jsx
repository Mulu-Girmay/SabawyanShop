import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useFormik } from 'formik';
import toast from 'react-hot-toast';
import { customOrdersApi } from '../api';
import { accountApi } from '../../account/api';
import {
  Button,
  Card,
  FormErrorBanner,
  ImageUploader,
  Input,
  PageHeader,
  Select,
  Stepper,
} from '../../../shared/components';
import { customRequestSchema } from '../../../shared/validation/schemas';
import { applyFormikApiError } from '../../../shared/utils/errorMessages';

const WIZARD_STEPS = ['Design brief', 'Measurements', 'Submit'];

export default function NewCustomRequestPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [measurements, setMeasurements] = useState([]);
  const [referenceImages, setReferenceImages] = useState([]);
  const [serverFieldErrors, setServerFieldErrors] = useState({});

  useEffect(() => {
    accountApi.getMeasurements().then((res) => setMeasurements(res.data || [])).catch(() => {});
  }, []);

  const formik = useFormik({
    initialValues: {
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
    },
    validationSchema: customRequestSchema,
    onSubmit: async (values, { setSubmitting, setErrors, setStatus }) => {
      setStatus('');
      setServerFieldErrors({});
      try {
        const res = await customOrdersApi.createRequest({
          sellerId: values.sellerId,
          sourceListingId: values.sourceListingId || null,
          brief: {
            garmentType: values.garmentType,
            cultureOrStyle: values.cultureOrStyle,
            referenceImages,
            fabricPreferences: values.fabricPreferences,
            colorPreferences: values.colorPreferences,
            occasion: values.occasion,
            eventDate: values.eventDate || undefined,
            budgetRange: {
              min: Number(values.budgetMin) || undefined,
              max: Number(values.budgetMax) || undefined,
              currency: 'ETB',
            },
            notes: values.notes,
          },
          measurementsId: values.inPersonMeasurement ? null : values.measurementsId || null,
          inPersonMeasurement: values.inPersonMeasurement,
        });
        toast.success('Custom design brief submitted');
        navigate(`/account/custom/${res.data._id}`);
      } catch (err) {
        const msg = applyFormikApiError(err, { setErrors, setStatus }, 'Could not submit request');
        if (err?.fieldErrors) setServerFieldErrors(err.fieldErrors);
        toast.error(msg);
      } finally {
        setSubmitting(false);
      }
    },
  });

  const handleNext = async () => {
    if (step === 0) {
      const errs = await formik.validateForm();
      formik.setTouched({
        sellerId: true,
        garmentType: true,
        budgetMin: true,
        budgetMax: true,
        notes: true,
      });
      if (Object.keys(errs).length > 0) {
        toast.error('Please fix the highlighted brief fields before continuing');
        return;
      }
    }
    setStep((s) => Math.min(2, s + 1));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="New custom design request"
        subtitle="Share your brief, reference photos, event date, and measurements."
      />

      <Stepper steps={WIZARD_STEPS} currentIndex={step} />

      <FormErrorBanner error={formik.status} fieldErrors={serverFieldErrors} />

      <form onSubmit={formik.handleSubmit} noValidate className="space-y-6 pb-20">
        {step === 0 && (
          <Card className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Seller ID"
                name="sellerId"
                value={formik.values.sellerId}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.sellerId && formik.errors.sellerId}
                hint="Prefilled when opened from a listing or seller shop"
              />
              <Input
                label="Garment type"
                name="garmentType"
                placeholder="Wedding habesha kemis, Kaba, Tilf..."
                value={formik.values.garmentType}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.garmentType && formik.errors.garmentType}
              />
              <Input
                label="Culture or style reference"
                name="cultureOrStyle"
                value={formik.values.cultureOrStyle}
                onChange={formik.handleChange}
              />
              <Input
                label="Occasion"
                name="occasion"
                value={formik.values.occasion}
                onChange={formik.handleChange}
                placeholder="Wedding, Timket, Graduation"
              />
              <Input
                label="Fabric preferences"
                name="fabricPreferences"
                value={formik.values.fabricPreferences}
                onChange={formik.handleChange}
                placeholder="Shemma cotton, silk border..."
              />
              <Input
                label="Color preferences"
                name="colorPreferences"
                value={formik.values.colorPreferences}
                onChange={formik.handleChange}
              />
              <Input
                label="Event date"
                name="eventDate"
                type="date"
                value={formik.values.eventDate}
                onChange={formik.handleChange}
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Budget min (ETB)"
                  name="budgetMin"
                  type="number"
                  value={formik.values.budgetMin}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.budgetMin && formik.errors.budgetMin}
                />
                <Input
                  label="Budget max (ETB)"
                  name="budgetMax"
                  type="number"
                  value={formik.values.budgetMax}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.budgetMax && formik.errors.budgetMax}
                />
              </div>
            </div>

            <Input
              label="Design notes"
              as="textarea"
              name="notes"
              rows={3}
              value={formik.values.notes}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.notes && formik.errors.notes}
            />

            <ImageUploader label="Reference images" images={referenceImages} onChange={setReferenceImages} max={6} />
          </Card>
        )}

        {step === 1 && (
          <Card className="space-y-4">
            <label className="flex min-h-[44px] items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                name="inPersonMeasurement"
                checked={formik.values.inPersonMeasurement}
                onChange={formik.handleChange}
                className="h-5 w-5"
              />
              Be measured in person by the tailor
            </label>

            {!formik.values.inPersonMeasurement && (
              <Select
                label="Select saved measurement profile"
                name="measurementsId"
                value={formik.values.measurementsId}
                onChange={formik.handleChange}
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
            <p><strong>Garment:</strong> {formik.values.garmentType || '—'}</p>
            <p><strong>Culture / style:</strong> {formik.values.cultureOrStyle || '—'}</p>
            <p><strong>Event date:</strong> {formik.values.eventDate || '—'}</p>
            <p><strong>Reference images:</strong> {referenceImages.length}</p>
          </Card>
        )}

        <div className="sticky bottom-20 z-20 flex justify-between rounded-[12px] border border-[#DDD6C5] bg-white p-4 md:bottom-4">
          <Button variant="outline" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
            Back
          </Button>
          {step < 2 ? (
            <Button onClick={handleNext}>Next step</Button>
          ) : (
            <Button type="submit" disabled={formik.isSubmitting}>
              {formik.isSubmitting ? 'Submitting...' : 'Send custom request'}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
