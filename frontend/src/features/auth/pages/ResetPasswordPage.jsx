import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authApi } from '../api';
import { Button, Input } from '../../../shared/components';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [token, setToken] = useState(params.get('token') || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authApi.resetPassword({ token, password });
      toast.success('Password reset successfully');
      navigate('/login');
    } catch (err) {
      setError(err.message || 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="font-heading text-2xl font-semibold text-[#1F2F5C]">Set new password</h1>

      {error && (
        <p role="alert" className="mt-4 rounded-[8px] bg-[#F8E2E1] p-3 text-xs font-medium text-[#842926]">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <Input
          label="Reset token"
          required
          value={token}
          onChange={(e) => setToken(e.target.value)}
        />
        <Input
          label="New password"
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Updating...' : 'Save new password'}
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
