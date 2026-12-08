import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import toast from 'react-hot-toast';
import { authApi } from '../api';
import { setCredentials, setTwoFactorPending } from '../slice';
import { Button, FormErrorBanner, Input } from '../../../shared/components';
import { loginSchema } from '../../../shared/validation/schemas';
import { applyFormikApiError } from '../../../shared/utils/errorMessages';
import { getDefaultDashboardPath } from '../../../shared/utils/authRedirect';

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const pending2FA = useSelector((s) => s.auth.twoFactorPendingToken);

  const [serverFieldErrors, setServerFieldErrors] = useState({});
  const from = location.state?.from?.pathname || '/';

  const loginForm = useFormik({
    initialValues: { identifier: '', password: '' },
    validationSchema: loginSchema,
    onSubmit: async (values, { setSubmitting, setErrors, setStatus }) => {
      setStatus('');
      setServerFieldErrors({});
      try {
        const res = await authApi.login(values);
        const data = res.data;
        if (data.requires2FA) {
          dispatch(setTwoFactorPending(data.tempToken));
          toast.success('Enter your 2FA verification code');
        } else {
          dispatch(
            setCredentials({
              user: data.user,
              token: data.accessToken,
              refreshToken: data.refreshToken,
              twoFactorVerified: true,
            }),
          );
          toast.success('Signed in');
          navigate(getDefaultDashboardPath(data.user, from), { replace: true });
        }
      } catch (err) {
        applyFormikApiError(err, { setErrors, setStatus }, 'Invalid credentials');
        if (err?.fieldErrors) setServerFieldErrors(err.fieldErrors);
      } finally {
        setSubmitting(false);
      }
    },
  });

  const twoFactorForm = useFormik({
    initialValues: { code: '' },
    validationSchema: Yup.object({
      code: Yup.string()
        .trim()
        .matches(/^\d{6}$/, 'Enter the 6-digit verification code')
        .required('Verification code is required'),
    }),
    onSubmit: async (values, { setSubmitting, setErrors, setStatus }) => {
      setStatus('');
      try {
        const res = await authApi.verify2FA({ tempToken: pending2FA, code: values.code });
        const data = res.data;
        dispatch(
          setCredentials({
            user: data.user,
            token: data.accessToken,
            refreshToken: data.refreshToken,
            twoFactorVerified: true,
          }),
        );
        toast.success('2FA verified');
        navigate('/admin', { replace: true });
      } catch (err) {
        applyFormikApiError(err, { setErrors, setStatus }, 'Invalid 2FA code');
      } finally {
        setSubmitting(false);
      }
    },
  });

  const activeStatus = pending2FA ? twoFactorForm.status : loginForm.status;

  return (
    <div>
      <h1 className="font-heading text-2xl font-semibold text-[#1F2F5C]">
        {pending2FA ? 'Admin Two-Factor Verification' : 'Log in'}
      </h1>
      <p className="mt-1 text-xs text-[#4A4F5B]">
        {pending2FA
          ? 'Enter the 6-digit verification code sent to your admin email.'
          : 'Sign in with your phone number or email address.'}
      </p>

      <FormErrorBanner error={activeStatus} fieldErrors={serverFieldErrors} className="mt-4" />

      {pending2FA ? (
        <form onSubmit={twoFactorForm.handleSubmit} noValidate className="mt-5 space-y-4">
          <Input
            label="Verification code"
            name="code"
            inputMode="numeric"
            value={twoFactorForm.values.code}
            onChange={twoFactorForm.handleChange}
            onBlur={twoFactorForm.handleBlur}
            error={twoFactorForm.touched.code && twoFactorForm.errors.code}
            placeholder="6-digit code"
          />
          <Button type="submit" disabled={twoFactorForm.isSubmitting} className="w-full">
            {twoFactorForm.isSubmitting ? 'Verifying...' : 'Verify 2FA'}
          </Button>
        </form>
      ) : (
        <form onSubmit={loginForm.handleSubmit} noValidate className="mt-5 space-y-4">
          <Input
            label="Phone number or email"
            name="identifier"
            value={loginForm.values.identifier}
            onChange={loginForm.handleChange}
            onBlur={loginForm.handleBlur}
            error={loginForm.touched.identifier && loginForm.errors.identifier}
            placeholder="+2519... or name@example.com"
          />
          <Input
            label="Password"
            name="password"
            type="password"
            value={loginForm.values.password}
            onChange={loginForm.handleChange}
            onBlur={loginForm.handleBlur}
            error={loginForm.touched.password && loginForm.errors.password}
          />
          <Button type="submit" disabled={loginForm.isSubmitting} className="w-full">
            {loginForm.isSubmitting ? 'Signing in...' : 'Log in'}
          </Button>
        </form>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDE5D4] pt-4 text-xs text-[#4A4F5B]">
        <Link to="/forgot-password" className="inline-flex min-h-[44px] items-center underline hover:text-[#1F2F5C]">
          Forgot password?
        </Link>
        <Link to="/verify" className="inline-flex min-h-[44px] items-center underline hover:text-[#1F2F5C]">
          Phone OTP login
        </Link>
        <Link to="/register" className="inline-flex min-h-[44px] items-center font-semibold text-[#1F2F5C] underline">
          Sign up
        </Link>
      </div>
    </div>
  );
}
