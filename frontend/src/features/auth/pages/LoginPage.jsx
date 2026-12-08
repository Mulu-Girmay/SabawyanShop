import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { authApi } from '../api';
import { setCredentials, setTwoFactorPending } from '../slice';
import { Button, Input } from '../../../shared/components';

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const pending2FA = useSelector((s) => s.auth.twoFactorPendingToken);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const from = location.state?.from?.pathname || '/';

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authApi.login({ identifier, password });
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
        navigate(from, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handle2FA = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authApi.verify2FA({ tempToken: pending2FA, code });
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
      setError(err.message || 'Invalid 2FA code');
    } finally {
      setLoading(false);
    }
  };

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

      {error && (
        <p role="alert" className="mt-4 rounded-[8px] bg-[#F8E2E1] p-3 text-xs font-medium text-[#842926]">
          {error}
        </p>
      )}

      {pending2FA ? (
        <form onSubmit={handle2FA} className="mt-5 space-y-4">
          <Input
            label="Verification code"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="6-digit code"
          />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Verifying...' : 'Verify 2FA'}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleLogin} className="mt-5 space-y-4">
          <Input
            label="Phone number or email"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="+2519... or name@example.com"
          />
          <Input
            label="Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Signing in...' : 'Log in'}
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
