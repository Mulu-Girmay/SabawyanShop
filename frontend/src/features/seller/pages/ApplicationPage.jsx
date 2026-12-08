import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { useFormik } from 'formik';
import toast from 'react-hot-toast';
import { sellerApi } from '../api';
import { setUser } from '../../auth/slice';
import {
  Badge,
  Button,
  Card,
  FormErrorBanner,
  ImageUploader,
  Input,
  PageHeader,
  Select,
} from '../../../shared/components';
import { sellerApplySchema } from '../../../shared/validation/schemas';
import { applyFormikApiError } from '../../../shared/utils/errorMessages';

export default function ApplicationPage() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const status = user?.sellerProfile?.verificationStatus;

  const [samplePhotos, setSamplePhotos] = useState([]);
  const [serverFieldErrors, setServerFieldErrors] = useState({});

  const formik = useFormik({
    initialValues: {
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
    },
    validationSchema: sellerApplySchema,
    onSubmit: async (values, { setSubmitting, setErrors, setStatus }) => {
      setStatus('');
      setServerFieldErrors({});
      try {
        const res = await sellerApi.apply({
          shopName: values.shopName,
          description: values.description,
          applicantType: values.applicantType,
          faydaId: values.faydaId || undefined,
          nationalId: values.nationalId || undefined,
          tradeLicenseNumber: values.tradeLicenseNumber || undefined,
          specialty: values.specialty,
          samplePhotos,
          acceptedPaymentMethods: values.accountNumber
            ? [
                {
                  method: values.paymentMethod,
                  accountName: values.accountName,
                  accountNumber: values.accountNumber,
                  bankName: values.bankName,
                },
              ]
            : [],
        });
        dispatch(setUser(res.data));
        toast.success('Seller application submitted');
      } catch (err) {
        const msg = applyFormikApiError(err, { setErrors, setStatus }, 'Application failed');
        if (err?.fieldErrors) setServerFieldErrors(err.fieldErrors);
        toast.error(msg);
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Become a seller"
        subtitle="Submit your identity documents, accepted payment details, and sample craft photos for admin review."
        actions={status ? <Badge status={status} /> : null}
      />

      {status === 'approved' && (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-[#2F7D6D]/40 bg-[#E3F1EE] text-sm text-[#1E564B]">
          <span>Your seller account is approved. Your Seller Dashboard and Buyer Account are unified under Dashboard.</span>
          <Link
            to="/seller"
            className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-4 text-xs font-semibold text-white hover:bg-[#3B5B92]"
          >
            Open Dashboard
          </Link>
        </Card>
      )}

      {status === 'more_info_requested' && (
        <Card className="border-[#8A5A12]/40 bg-[#F3E4C2] text-sm text-[#5E3C08]">
          Admin requested more information: {user?.sellerProfile?.infoRequestNote || 'Please update your details and resubmit.'}
        </Card>
      )}

      <Card>
        <FormErrorBanner error={formik.status} fieldErrors={serverFieldErrors} className="mb-4" />
        <form onSubmit={formik.handleSubmit} noValidate className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Shop name"
              name="shopName"
              value={formik.values.shopName}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.shopName && formik.errors.shopName}
            />
            <Select
              label="Applicant type"
              name="applicantType"
              value={formik.values.applicantType}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              options={[
                { value: 'individual', label: 'Individual artisan' },
                { value: 'business', label: 'Registered business' },
              ]}
            />
            <Input
              label="Fayda ID"
              name="faydaId"
              value={formik.values.faydaId}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.faydaId && formik.errors.faydaId}
              hint="Stored encrypted; visible only to admins"
            />
            <Input
              label="National ID (if no Fayda ID)"
              name="nationalId"
              value={formik.values.nationalId}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.nationalId && formik.errors.nationalId}
            />
            <Input
              label="Trade license number (if business)"
              name="tradeLicenseNumber"
              value={formik.values.tradeLicenseNumber}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.tradeLicenseNumber && formik.errors.tradeLicenseNumber}
            />
            <Input
              label="Cultural specialty"
              name="specialty"
              value={formik.values.specialty}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.specialty && formik.errors.specialty}
              placeholder="Habesha kemis, silverwork, jebena..."
            />
          </div>

          <Input
            label="Shop description"
            as="textarea"
            name="description"
            rows={3}
            value={formik.values.description}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.description && formik.errors.description}
          />

          <div className="border-t border-[#EDE5D4] pt-4">
            <h2 className="mb-3 font-heading text-base font-semibold text-[#1F2F5C]">
              Accepted payment account (shown to buyers)
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Method"
                name="paymentMethod"
                value={formik.values.paymentMethod}
                onChange={formik.handleChange}
                options={[
                  { value: 'telebirr', label: 'Telebirr' },
                  { value: 'bank_transfer', label: 'Bank transfer' },
                  { value: 'cash', label: 'Cash' },
                  { value: 'remittance', label: 'Remittance' },
                ]}
              />
              <Input
                label="Bank / provider name"
                name="bankName"
                value={formik.values.bankName}
                onChange={formik.handleChange}
              />
              <Input
                label="Account holder name"
                name="accountName"
                value={formik.values.accountName}
                onChange={formik.handleChange}
              />
              <Input
                label="Account or phone number"
                name="accountNumber"
                value={formik.values.accountNumber}
                onChange={formik.handleChange}
              />
            </div>
          </div>

          <ImageUploader
            label="Sample craft photos"
            images={samplePhotos}
            onChange={setSamplePhotos}
            max={5}
          />

          <Button type="submit" disabled={formik.isSubmitting}>
            {formik.isSubmitting ? 'Submitting...' : 'Submit seller application'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
