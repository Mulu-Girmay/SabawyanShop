import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authApi } from '../api';
import { Button, Input } from '../../../shared/components';

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authApi.forgotPassword({ identifier });
      setSent(true);
      toast.success('Reset instructions sent');
    } catch (err) {
      setError(err.message || 'Could not process request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="font-heading text-2xl font-semibold text-[#1F2F5C]">Forgot password</h1>
      <p className="mt-1 text-xs text-[#4A4F5B]">
        Enter your phone number or email address to request a reset.
      </p>

      {error && (
        <p role="alert" className="mt-4 rounded-[8px] bg-[#F8E2E1] p-3 text-xs font-medium text-[#842926]">
          {error}
        </p>
      )}

      {sent ? (
        <p className="mt-5 rounded-[8px] border border-[#2F7D6D]/30 bg-[#E3F1EE] p-3 text-sm text-[#1E564B]">
          Password reset instructions have been sent.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <Input
            label="Phone number or email"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="+2519... or name@example.com"
          />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Sending...' : 'Request reset'}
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

