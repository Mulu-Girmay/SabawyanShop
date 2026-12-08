import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { authApi } from '../api';
import { setCredentials } from '../slice';
import { Button, Input } from '../../../shared/components';

export default function VerifyOtpPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [phone, setPhone] = useState('');
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const refs = useRef([]);

  const handleSend = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authApi.sendOtp({ phone });
      setSent(true);
      toast.success(res.devOtp ? `OTP sent (dev: ${res.devOtp})` : 'OTP sent to your phone');
    } catch (err) {
      setError(err.message || 'Could not send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleDigitChange = (idx, val) => {
    const clean = val.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    if (clean && idx < 5) {
      refs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      refs.current[idx - 1]?.focus();
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    const otp = digits.join('');
    if (otp.length < 6) {
      setError('Enter all 6 digits of your OTP code');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await authApi.verifyOtp({ phone, otp });
      const data = res.data;
      dispatch(
        setCredentials({
          user: data.user,
          token: data.accessToken,
          refreshToken: data.refreshToken,
        }),
      );
      toast.success('Phone verified');
      navigate('/');
    } catch (err) {
      setError(err.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="font-heading text-2xl font-semibold text-[#1F2F5C]">Verify OTP</h1>
      <p className="mt-1 text-xs text-[#4A4F5B]">
        Enter your phone number to receive a 6-digit verification code.
      </p>

      {error && (
        <p role="alert" className="mt-4 rounded-[8px] bg-[#F8E2E1] p-3 text-xs font-medium text-[#842926]">
          {error}
        </p>
      )}

      <form onSubmit={sent ? handleVerify : handleSend} className="mt-5 space-y-4">
        <Input
          label="Phone number"
          type="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+2519..."
        />

        {sent && (
          <div>
            <p className="mb-2 text-xs font-semibold text-[#1C2230]">6-digit code</p>
            <div className="grid grid-cols-6 gap-2">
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
          </div>
        )}

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Please wait...' : sent ? 'Verify code' : 'Send OTP'}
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
