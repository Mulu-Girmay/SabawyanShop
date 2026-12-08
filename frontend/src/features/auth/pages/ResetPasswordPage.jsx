import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useFormik } from 'formik';
import toast from 'react-hot-toast';
import { authApi } from '../api';
import { Button, FormErrorBanner, Input } from '../../../shared/components';
import { resetPasswordSchema } from '../../../shared/validation/schemas';
import { applyFormikApiError } from '../../../shared/utils/errorMessages';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const formik = useFormik({
    initialValues: {
      token: params.get('token') || '',
      password: '',
      confirmPassword: '',
    },
    validationSchema: resetPasswordSchema,
    onSubmit: async (values, { setSubmitting, setErrors, setStatus }) => {
      setStatus('');
      try {
        await authApi.resetPassword({ token: values.token, password: values.password });
        toast.success('Password reset successfully');
        navigate('/login');
      } catch (err) {
        applyFormikApiError(err, { setErrors, setStatus }, 'Reset failed');
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <div>
      <h1 className="font-heading text-2xl font-semibold text-[#1F2F5C]">Set new password</h1>

      <FormErrorBanner error={formik.status} className="mt-4" />

      <form onSubmit={formik.handleSubmit} noValidate className="mt-5 space-y-4">
        <Input
          label="Reset token"
          name="token"
          value={formik.values.token}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.token && formik.errors.token}
        />
        <Input
          label="New password"
          name="password"
          type="password"
          value={formik.values.password}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.password && formik.errors.password}
        />
        <Input
          label="Confirm new password"
          name="confirmPassword"
          type="password"
          value={formik.values.confirmPassword}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.confirmPassword && formik.errors.confirmPassword}
        />
        <Button type="submit" disabled={formik.isSubmitting} className="w-full">
          {formik.isSubmitting ? 'Updating...' : 'Save new password'}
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
