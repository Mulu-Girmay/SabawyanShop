import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFormik } from 'formik';
import toast from 'react-hot-toast';
import { authApi } from '../api';
import { Button, FormErrorBanner, Input } from '../../../shared/components';
import { forgotPasswordSchema } from '../../../shared/validation/schemas';
import { applyFormikApiError } from '../../../shared/utils/errorMessages';

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);

  const formik = useFormik({
    initialValues: { identifier: '' },
    validationSchema: forgotPasswordSchema,
    onSubmit: async (values, { setSubmitting, setErrors, setStatus }) => {
      setStatus('');
      try {
        await authApi.forgotPassword(values);
        setSent(true);
        toast.success('Reset instructions sent');
      } catch (err) {
        applyFormikApiError(err, { setErrors, setStatus }, 'Could not process request');
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <div>
      <h1 className="font-heading text-2xl font-semibold text-[#1F2F5C]">Forgot password</h1>
      <p className="mt-1 text-xs text-[#4A4F5B]">
        Enter your phone number or email address to request a reset.
      </p>

      <FormErrorBanner error={formik.status} className="mt-4" />

      {sent ? (
        <p className="mt-5 rounded-[8px] border border-[#2F7D6D]/30 bg-[#E3F1EE] p-3 text-sm text-[#1E564B]">
          Password reset instructions have been sent.
        </p>
      ) : (
        <form onSubmit={formik.handleSubmit} noValidate className="mt-5 space-y-4">
          <Input
            label="Phone number or email"
            name="identifier"
            value={formik.values.identifier}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.identifier && formik.errors.identifier}
            placeholder="+2519... or name@example.com"
          />
          <Button type="submit" disabled={formik.isSubmitting} className="w-full">
            {formik.isSubmitting ? 'Sending...' : 'Request reset'}
          </Button>
        </form>
      )}

      <p className="mt-4 text-center text-xs text-[#4A4F5B]">
        <Link to="/login" className="inline-flex min-h-[44px] items-center underline hover:text-[#1F2F5C]">
          Back to Log in
        </Link>
      </p>
    </div>
  );
}
