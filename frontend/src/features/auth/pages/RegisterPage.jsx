import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { authApi } from '../api';
import { setCredentials } from '../slice';
import { Button, Input, Select } from '../../../shared/components';

export default function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: '',
    language: 'en',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = Object.fromEntries(
        Object.entries(form).filter(([, v]) => v !== ''),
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
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="font-heading text-2xl font-semibold text-[#1F2F5C]">Create account</h1>
      <p className="mt-1 text-xs text-[#4A4F5B]">
        Start with your phone number (or use email).
      </p>

      {error && (
        <p role="alert" className="mt-4 rounded-[8px] bg-[#F8E2E1] p-3 text-xs font-medium text-[#842926]">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <Input
          label="Full name"
          required
          value={form.fullName}
          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
        />
        <Input
          label="Phone number"
          type="tel"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          placeholder="+2519..."
        />
        <Input
          label="Email (optional if phone provided)"
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <Input
          label="Password"
          type="password"
          required
          minLength={6}
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <Select
          label="Preferred language"
          value={form.language}
          onChange={(e) => setForm({ ...form, language: e.target.value })}
          options={[
            { value: 'en', label: 'English' },
            { value: 'am', label: 'አማርኛ (Amharic)' },
            { value: 'om', label: 'Afaan Oromoo' },
            { value: 'ti', label: 'ትግርኛ (Tigrinya)' },
          ]}
        />
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Creating account...' : 'Sign up'}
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
