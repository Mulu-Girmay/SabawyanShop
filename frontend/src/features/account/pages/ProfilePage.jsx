import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { accountApi } from '../api';
import { setUser } from '../../auth/slice';
import {
  Button,
  Card,
  EmptyState,
  ProfileSkeleton,
  Input,
  PageHeader,
  Select,
  Tabs,
} from '../../../shared/components';

const PROFILE_TABS = [
  { id: 'profile', label: 'Profile' },
  { id: 'addresses', label: 'Addresses' },
  { id: 'measurements', label: 'Measurements' },
  { id: 'language', label: 'Language & currency' },
  { id: 'notifications', label: 'Notifications' },
];

export default function ProfilePage() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const [tab, setTab] = useState('profile');
  const [loading, setLoading] = useState(true);
  const [measurements, setMeasurements] = useState([]);
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    bio: user?.bio || '',
    language: user?.language || 'en',
    preferredCurrency: user?.preferredCurrency || 'ETB',
    calendarPreference: user?.calendarPreference || 'both',
    emailNotif: user?.preferences?.notifications?.email ?? true,
    inAppNotif: user?.preferences?.notifications?.inApp ?? true,
    smsNotif: user?.preferences?.notifications?.sms ?? false,
  });
  const [newMeas, setNewMeas] = useState({
    label: '', unit: 'cm', chest: '', waist: '', hips: '', garmentLength: '',
  });
  const [newAddr, setNewAddr] = useState({
    name: '', address: '', subCity: '', city: 'Addis Ababa', country: 'Ethiopia', landmark: '', phone: '',
  });

  useEffect(() => {
    accountApi
      .getMeasurements()
      .then((res) => setMeasurements(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await accountApi.updateProfile({
        fullName: form.fullName,
        bio: form.bio,
        language: form.language,
        preferredCurrency: form.preferredCurrency,
        calendarPreference: form.calendarPreference,
        preferences: {
          ...(user?.preferences || {}),
          notifications: {
            ...(user?.preferences?.notifications || {}),
            email: form.emailNotif,
            inApp: form.inAppNotif,
            sms: form.smsNotif,
          },
        },
      });
      dispatch(setUser(res.data));
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message || 'Could not update profile');
    }
  };

  const addMeasurement = async (e) => {
    e.preventDefault();
    try {
      const res = await accountApi.createMeasurement({
        label: newMeas.label,
        unit: newMeas.unit,
        values: {
          chest: Number(newMeas.chest) || undefined,
          waist: Number(newMeas.waist) || undefined,
          hips: Number(newMeas.hips) || undefined,
          garmentLength: Number(newMeas.garmentLength) || undefined,
        },
      });
      setMeasurements((prev) => [res.data, ...prev]);
      setNewMeas({ label: '', unit: 'cm', chest: '', waist: '', hips: '', garmentLength: '' });
      toast.success('Measurement profile saved');
    } catch (err) {
      toast.error(err.message || 'Could not save measurements');
    }
  };

  const addAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await accountApi.addAddress(newAddr);
      dispatch(setUser({ ...user, addresses: res.data }));
      setNewAddr({ name: '', address: '', subCity: '', city: 'Addis Ababa', country: 'Ethiopia', landmark: '', phone: '' });
      toast.success('Address added');
    } catch (err) {
      toast.error(err.message || 'Could not add address');
    }
  };

  if (loading) return <ProfileSkeleton />;

  return (
    <div>
      <PageHeader
        title="Profile & settings"
        subtitle="Manage your profile, saved addresses, reusable measurements, language, and notification channels."
      />

      <Tabs tabs={PROFILE_TABS} active={tab} onChange={setTab} />

      {tab === 'profile' && (
        <Card>
          <form onSubmit={saveProfile} className="space-y-4">
            <Input
              label="Full name"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
            <div>
              <label htmlFor="prof-bio" className="mb-1.5 block text-xs font-semibold text-[#1C2230]">
                Bio
              </label>
              <textarea
                id="prof-bio"
                rows={3}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className="w-full rounded-[8px] border border-[#DDD6C5] bg-white p-3 text-sm"
              />
            </div>
            <Button type="submit">Save profile</Button>
          </form>
        </Card>
      )}

      {tab === 'language' && (
        <Card>
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Select
                label="Language"
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
                options={[
                  { value: 'en', label: 'English' },
                  { value: 'am', label: 'አማርኛ (Amharic)' },
                  { value: 'om', label: 'Afaan Oromoo' },
                  { value: 'ti', label: 'ትግርኛ (Tigrinya)' },
                ]}
              />
              <Select
                label="Currency display"
                value={form.preferredCurrency}
                onChange={(e) => setForm({ ...form, preferredCurrency: e.target.value })}
                options={[
                  { value: 'ETB', label: 'ETB' },
                  { value: 'USD', label: 'USD' },
                  { value: 'EUR', label: 'EUR' },
                  { value: 'GBP', label: 'GBP' },
                ]}
              />
              <Select
                label="Calendar"
                value={form.calendarPreference}
                onChange={(e) => setForm({ ...form, calendarPreference: e.target.value })}
                options={[
                  { value: 'both', label: 'Gregorian + Ethiopian' },
                  { value: 'gregorian', label: 'Gregorian' },
                  { value: 'ethiopian', label: 'Ethiopian' },
                ]}
              />
            </div>
            <Button type="submit">Save preferences</Button>
          </form>
        </Card>
      )}

      {tab === 'notifications' && (
        <Card>
          <form onSubmit={saveProfile} className="space-y-4">
            <label className="flex min-h-[44px] items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={form.inAppNotif}
                onChange={(e) => setForm({ ...form, inAppNotif: e.target.checked })}
                className="h-5 w-5"
              />
              In-app notifications
            </label>
            <label className="flex min-h-[44px] items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={form.emailNotif}
                onChange={(e) => setForm({ ...form, emailNotif: e.target.checked })}
                className="h-5 w-5"
              />
              Email alerts and digests
            </label>
            <label className="flex min-h-[44px] items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={form.smsNotif}
                onChange={(e) => setForm({ ...form, smsNotif: e.target.checked })}
                className="h-5 w-5"
              />
              SMS updates
            </label>
            <Button type="submit">Save notification settings</Button>
          </form>
        </Card>
      )}

      {tab === 'addresses' && (
        <div className="space-y-4">
          <Card>
            <form onSubmit={addAddress} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input label="Label" placeholder="Home, Work" value={newAddr.name} onChange={(e) => setNewAddr({ ...newAddr, name: e.target.value })} />
              <Input label="Phone" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} />
              <Input label="City" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} />
              <Input label="Sub-city / Region" value={newAddr.subCity} onChange={(e) => setNewAddr({ ...newAddr, subCity: e.target.value })} />
              <Input label="Landmark" value={newAddr.landmark} onChange={(e) => setNewAddr({ ...newAddr, landmark: e.target.value })} />
              <Input label="Country" value={newAddr.country} onChange={(e) => setNewAddr({ ...newAddr, country: e.target.value })} />
              <div className="sm:col-span-2">
                <Button type="submit">Add address</Button>
              </div>
            </form>
          </Card>
          {(user?.addresses || []).length === 0 ? (
            <EmptyState title="No saved addresses yet" />
          ) : (
            (user?.addresses || []).map((a, idx) => (
              <Card key={idx} className="text-sm">
                <p className="font-semibold">{a.name || 'Address'} — {a.city}</p>
                <p className="text-[#4A4F5B]">{a.subCity} {a.landmark} ({a.country})</p>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'measurements' && (
        <div className="space-y-4">
          <Card>
            <form onSubmit={addMeasurement} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Input label="Profile label" required placeholder="My Kemis" value={newMeas.label} onChange={(e) => setNewMeas({ ...newMeas, label: e.target.value })} />
              <Input label="Chest (cm)" type="number" value={newMeas.chest} onChange={(e) => setNewMeas({ ...newMeas, chest: e.target.value })} />
              <Input label="Waist (cm)" type="number" value={newMeas.waist} onChange={(e) => setNewMeas({ ...newMeas, waist: e.target.value })} />
              <Input label="Hips (cm)" type="number" value={newMeas.hips} onChange={(e) => setNewMeas({ ...newMeas, hips: e.target.value })} />
              <Input label="Garment length (cm)" type="number" value={newMeas.garmentLength} onChange={(e) => setNewMeas({ ...newMeas, garmentLength: e.target.value })} />
              <div className="flex items-end">
                <Button type="submit" className="w-full">Save measurements</Button>
              </div>
            </form>
          </Card>
          {measurements.length === 0 ? (
            <EmptyState title="No saved measurement profiles yet" />
          ) : (
            measurements.map((m) => (
              <Card key={m._id} className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-semibold">{m.label} ({m.unit})</p>
                  <p className="text-xs text-[#4A4F5B]">
                    Chest: {m.values?.chest || '—'} | Waist: {m.values?.waist || '—'} | Hips: {m.values?.hips || '—'} | Length: {m.values?.garmentLength || '—'}
                  </p>
                </div>
                <Button
                  variant="danger"
                  onClick={() => accountApi.deleteMeasurement(m._id).then(() => setMeasurements((prev) => prev.filter((x) => x._id !== m._id)))}
                >
                  Delete
                </Button>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}
