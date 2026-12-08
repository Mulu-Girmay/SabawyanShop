import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import toast from 'react-hot-toast';
import { authApi } from '../api';
import { setCredentials } from '../slice';
import { Button, FormErrorBanner, Input } from '../../../shared/components';
import { verifyOtpSchema } from '../../../shared/validation/schemas';
import { applyFormikApiError } from '../../../shared/utils/errorMessages';
import { getDefaultDashboardPath } from '../../../shared/utils/authRedirect';

export default function VerifyOtpPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [sent, setSent] = useState(false);
  const refs = useRef([]);

  const formik = useFormik({
    initialValues: { phone: '', otp: '' },
    validationSchema: sent
      ? verifyOtpSchema
      : Yup.object({
          phone: verifyOtpSchema.fields.phone,
        }),
    onSubmit: async (values, { setSubmitting, setErrors, setStatus }) => {
      setStatus('');
      try {
        if (!sent) {
          const res = await authApi.sendOtp({ phone: values.phone });
          setSent(true);
          toast.success(res.devOtp ? `OTP sent (dev: ${res.devOtp})` : 'OTP sent to your phone');
        } else {
          const res = await authApi.verifyOtp({ phone: values.phone, otp: values.otp });
          const data = res.data;
          dispatch(
            setCredentials({
              user: data.user,
              token: data.accessToken,
              refreshToken: data.refreshToken,
            }),
          );
          toast.success('Phone verified');
          navigate(getDefaultDashboardPath(data.user, '/'));
        }
      } catch (err) {
        applyFormikApiError(err, { setErrors, setStatus }, sent ? 'Invalid OTP' : 'Could not send OTP');
      } finally {
        setSubmitting(false);
      }
    },
  });

  const handleDigitChange = (idx, val) => {
    const clean = val.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    formik.setFieldValue('otp', next.join(''));
    if (clean && idx < 5) {
      refs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      refs.current[idx - 1]?.focus();
    }
  };

  return (
    <div>
      <h1 className="font-heading text-2xl font-semibold text-[#1F2F5C]">Verify OTP</h1>
      <p className="mt-1 text-xs text-[#4A4F5B]">
        Enter your phone number to receive a 6-digit verification code.
      </p>

      <FormErrorBanner error={formik.status} className="mt-4" />

      <form onSubmit={formik.handleSubmit} noValidate className="mt-5 space-y-4">
        <Input
          label="Phone number"
          name="phone"
          type="tel"
          value={formik.values.phone}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.phone && formik.errors.phone}
          placeholder="+2519..."
        />

        {sent && (
          <div>
            <p className="mb-2 text-xs font-semibold text-[#1C2230]">6-digit code</p>
            <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
              {digits.map((d, idx) => (
                <input
                  key={idx}
                  ref={(el) => { refs.current[idx] = el; }}
                  aria-label={`OTP digit ${idx + 1}`}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={d}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  className="min-h-[44px] w-full rounded-[8px] border border-[#DDD6C5] bg-white text-center text-base font-semibold text-[#1F2F5C] focus:border-[#1F2F5C] focus:outline-none"
                />
              ))}
            </div>
            {formik.touched.otp && formik.errors.otp && (
              <p role="alert" className="mt-1 text-xs font-medium text-[#B3433F]">
                {formik.errors.otp}
              </p>
            )}
          </div>
        )}

        <Button type="submit" disabled={formik.isSubmitting} className="w-full">
          {formik.isSubmitting ? 'Please wait...' : sent ? 'Verify code' : 'Send OTP'}
        </Button>
      </form>

      <p className="mt-4 text-center text-xs text-[#4A4F5B]">
        <Link to="/login" className="inline-flex min-h-[44px] items-center underline hover:text-[#1F2F5C]">
          Back to Log in
        </Link>
      </p>
    </div>
  );
}
