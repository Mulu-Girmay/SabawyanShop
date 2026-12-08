import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { sellerApi } from '../api';
import { setUser } from '../../auth/slice';
import {
  Badge,
  Button,
  Card,
  ImageUploader,
  Input,
  PageHeader,
  Select,
} from '../../../shared/components';

export default function ApplicationPage() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const status = user?.sellerProfile?.verificationStatus;

  const [form, setForm] = useState({
    shopName: user?.sellerProfile?.shopName || '',
    description: user?.sellerProfile?.description || '',
    applicantType: 'individual',
    faydaId: '',
    nationalId: '',
    tradeLicenseNumber: '',
    specialty: '',
    paymentMethod: 'telebirr',
    accountName: '',
    accountNumber: '',
    bankName: '',
  });
  const [samplePhotos, setSamplePhotos] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.faydaId && !form.nationalId) {
      return toast.error('Fayda ID or National ID is required');
    }
    setSubmitting(true);
    try {
      const res = await sellerApi.apply({
        shopName: form.shopName,
        description: form.description,
        applicantType: form.applicantType,
        faydaId: form.faydaId || undefined,
        nationalId: form.nationalId || undefined,
        tradeLicenseNumber: form.tradeLicenseNumber || undefined,
        specialty: form.specialty,
        samplePhotos,
        acceptedPaymentMethods: form.accountNumber
          ? [
              {
                method: form.paymentMethod,
                accountName: form.accountName,
                accountNumber: form.accountNumber,
                bankName: form.bankName,
              },
            ]
          : [],
      });
      dispatch(setUser(res.data));
      toast.success('Seller application submitted');
    } catch (err) {
      toast.error(err.message || 'Application failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Become a seller"
        subtitle="Submit your identity documents, accepted payment details, and sample craft photos for admin review."
        actions={status ? <Badge status={status} /> : null}
      />

      {status === 'approved' && (
        <Card className="border-[#2F7D6D]/40 bg-[#E3F1EE] text-sm text-[#1E564B]">
          Your seller account is approved. You can access the Seller Hub from the top bar.
        </Card>
      )}

      {status === 'more_info_requested' && (
        <Card className="border-[#8A5A12]/40 bg-[#F3E4C2] text-sm text-[#5E3C08]">
          Admin requested more information: {user?.sellerProfile?.infoRequestNote || 'Please update your details and resubmit.'}
        </Card>
      )}

      <Card>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Shop name"
              required
              value={form.shopName}
              onChange={(e) => setForm({ ...form, shopName: e.target.value })}
            />
            <Select
              label="Applicant type"
              value={form.applicantType}
              onChange={(e) => setForm({ ...form, applicantType: e.target.value })}
              options={[
                { value: 'individual', label: 'Individual artisan' },
                { value: 'business', label: 'Registered business' },
              ]}
            />
            <Input
              label="Fayda ID"
              value={form.faydaId}
              onChange={(e) => setForm({ ...form, faydaId: e.target.value })}
              hint="Stored encrypted; visible only to admins"
            />
            <Input
              label="National ID (if no Fayda ID)"
              value={form.nationalId}
              onChange={(e) => setForm({ ...form, nationalId: e.target.value })}
            />
            <Input
              label="Trade license number (if business)"
              value={form.tradeLicenseNumber}
              onChange={(e) => setForm({ ...form, tradeLicenseNumber: e.target.value })}
            />
            <Input
              label="Cultural specialty"
              value={form.specialty}
              onChange={(e) => setForm({ ...form, specialty: e.target.value })}
              placeholder="Habesha kemis, silverwork, jebena..."
            />
          </div>

          <div>
            <label htmlFor="app-desc" className="mb-1.5 block text-xs font-semibold text-[#1C2230]">
              Shop description
            </label>
            <textarea
              id="app-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-[8px] border border-[#DDD6C5] bg-white p-3 text-sm"
            />
          </div>

          <div className="border-t border-[#EDE5D4] pt-4">
            <h2 className="mb-3 font-heading text-base font-semibold text-[#1F2F5C]">
              Accepted payment account (shown to buyers)
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Method"
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                options={[
                  { value: 'telebirr', label: 'Telebirr' },
                  { value: 'bank_transfer', label: 'Bank transfer' },
                  { value: 'cash', label: 'Cash' },
                  { value: 'remittance', label: 'Remittance' },
                ]}
              />
              <Input
                label="Bank / provider name"
                value={form.bankName}
                onChange={(e) => setForm({ ...form, bankName: e.target.value })}
              />
              <Input
                label="Account holder name"
                value={form.accountName}
                onChange={(e) => setForm({ ...form, accountName: e.target.value })}
              />
              <Input
                label="Account or phone number"
                value={form.accountNumber}
                onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
              />
            </div>
          </div>

          <ImageUploader
            label="Sample craft photos"
            images={samplePhotos}
            onChange={setSamplePhotos}
            max={5}
          />

          <Button type="submit" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit seller application'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
