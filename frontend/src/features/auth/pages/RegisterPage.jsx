import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useFormik } from 'formik';
import toast from 'react-hot-toast';
import { authApi } from '../api';
import { setCredentials } from '../slice';
import { Button, FormErrorBanner, Input, Select } from '../../../shared/components';
import { registerSchema } from '../../../shared/validation/schemas';
import { applyFormikApiError } from '../../../shared/utils/errorMessages';

export default function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [serverFieldErrors, setServerFieldErrors] = useState({});

  const formik = useFormik({
    initialValues: {
      fullName: '',
      phone: '',
      email: '',
      password: '',
      language: 'en',
      preferredCurrency: 'ETB',
    },
    validationSchema: registerSchema,
    onSubmit: async (values, { setSubmitting, setErrors, setStatus }) => {
      setStatus('');
      setServerFieldErrors({});
      try {
        const payload = Object.fromEntries(
          Object.entries(values).filter(([, v]) => v !== ''),
        );
        const res = await authApi.register(payload);
        const data = res.data;
        dispatch(
          setCredentials({
            user: data.user,
            token: data.accessToken,
            refreshToken: data.refreshToken,
          }),
        );
        toast.success('Account created');
        navigate('/');
      } catch (err) {
        applyFormikApiError(err, { setErrors, setStatus }, 'Registration failed');
        if (err?.fieldErrors) setServerFieldErrors(err.fieldErrors);
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <div>
      <h1 className="font-heading text-2xl font-semibold text-[#1F2F5C]">Create account</h1>
      <p className="mt-1 text-xs text-[#4A4F5B]">
        Start with your phone number (or use email).
      </p>

      <FormErrorBanner error={formik.status} fieldErrors={serverFieldErrors} className="mt-4" />

      <form onSubmit={formik.handleSubmit} noValidate className="mt-5 space-y-4">
        <Input
          label="Full name"
          name="fullName"
          value={formik.values.fullName}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.fullName && formik.errors.fullName}
        />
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
        <Input
          label="Email (optional if phone provided)"
          name="email"
          type="email"
          value={formik.values.email}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.email && formik.errors.email}
        />
        <Input
          label="Password"
          name="password"
          type="password"
          value={formik.values.password}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.password && formik.errors.password}
          hint="At least 6 characters."
        />
        <Select
          label="Preferred language"
          name="language"
          value={formik.values.language}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.language && formik.errors.language}
          options={[
            { value: 'en', label: 'English' },
            { value: 'am', label: 'አማርኛ (Amharic)' },
            { value: 'om', label: 'Afaan Oromoo' },
            { value: 'ti', label: 'ትግርኛ (Tigrinya)' },
          ]}
        />
        <Button type="submit" disabled={formik.isSubmitting} className="w-full">
          {formik.isSubmitting ? 'Creating account...' : 'Sign up'}
        </Button>
      </form>

      <p className="mt-4 text-center text-xs text-[#4A4F5B]">
        Already registered?{' '}
        <Link to="/login" className="inline-flex min-h-[44px] items-center font-semibold text-[#1F2F5C] underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
