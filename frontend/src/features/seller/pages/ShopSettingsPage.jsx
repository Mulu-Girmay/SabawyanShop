import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { sellerApi } from '../api';
import { Button, Card, FormSkeleton, Input, PageHeader } from '../../../shared/components';

export default function ShopSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    shopName: '',
    description: '',
    specialty: '',
    vacationEnabled: false,
    vacationMessage: '',
    acceptedPaymentMethods: [],
    defaultDeliveryAreas: [],
  });

  useEffect(() => {
    sellerApi
      .getMyProfile()
      .then((res) => {
        const sp = res.data?.sellerProfile || {};
        setForm({
          shopName: sp.shopName || '',
          description: sp.description || '',
          specialty: sp.specialty || '',
          vacationEnabled: Boolean(sp.vacationMode?.enabled),
          vacationMessage: sp.vacationMode?.message || '',
          acceptedPaymentMethods: sp.acceptedPaymentMethods || [],
          defaultDeliveryAreas: sp.defaultDeliveryAreas || [],
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const addPaymentMethod = () => {
    setForm((prev) => ({
      ...prev,
      acceptedPaymentMethods: [
        ...prev.acceptedPaymentMethods,
        { method: 'telebirr', bankName: '', accountName: '', accountNumber: '' },
      ],
    }));
  };

  const addDeliveryArea = () => {
    setForm((prev) => ({
      ...prev,
      defaultDeliveryAreas: [
        ...prev.defaultDeliveryAreas,
        { area: 'Addis Ababa', fee: 0, estimatedDays: 2, isInternational: false },
      ],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await sellerApi.updateMyProfile({
        shopName: form.shopName,
        description: form.description,
        specialty: form.specialty,
        vacationMode: { enabled: form.vacationEnabled, message: form.vacationMessage },
        acceptedPaymentMethods: form.acceptedPaymentMethods,
        defaultDeliveryAreas: form.defaultDeliveryAreas,
      });
      toast.success('Shop settings saved');
    } catch (err) {
      toast.error(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <FormSkeleton />;

  return (
    <div>
      <PageHeader
        title="Shop settings"
        subtitle="Configure shop profile, accepted payment accounts, delivery areas, and vacation mode."
      />

      <form onSubmit={handleSave} className="space-y-6">
        <Card className="space-y-4">
          <Input label="Shop name" value={form.shopName} onChange={(e) => setForm({ ...form, shopName: e.target.value })} />
          <Input label="Specialty" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} />
          <div>
            <label htmlFor="ss-desc" className="mb-1.5 block text-xs font-semibold">Shop description</label>
            <textarea
              id="ss-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-[8px] border border-[#DDD6C5] bg-white p-3 text-sm"
            />
          </div>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Accepted payment methods</h2>
            <Button variant="outline" onClick={addPaymentMethod}>Add method</Button>
          </div>
          {form.acceptedPaymentMethods.map((m, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-2 border-t border-[#EDE5D4] pt-3 sm:grid-cols-4">
              <Input
                label="Method"
                value={m.method}
                onChange={(e) => {
                  const next = [...form.acceptedPaymentMethods];
                  next[idx] = { ...next[idx], method: e.target.value };
                  setForm({ ...form, acceptedPaymentMethods: next });
                }}
              />
              <Input
                label="Bank / provider"
                value={m.bankName || ''}
                onChange={(e) => {
                  const next = [...form.acceptedPaymentMethods];
                  next[idx] = { ...next[idx], bankName: e.target.value };
                  setForm({ ...form, acceptedPaymentMethods: next });
                }}
              />
              <Input
                label="Account name"
                value={m.accountName || ''}
                onChange={(e) => {
                  const next = [...form.acceptedPaymentMethods];
                  next[idx] = { ...next[idx], accountName: e.target.value };
                  setForm({ ...form, acceptedPaymentMethods: next });
                }}
              />
              <Input
                label="Account number"
                value={m.accountNumber || ''}
                onChange={(e) => {
                  const next = [...form.acceptedPaymentMethods];
                  next[idx] = { ...next[idx], accountNumber: e.target.value };
                  setForm({ ...form, acceptedPaymentMethods: next });
                }}
              />
            </div>
          ))}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Delivery areas &amp; fees</h2>
            <Button variant="outline" onClick={addDeliveryArea}>Add area</Button>
          </div>
          {form.defaultDeliveryAreas.map((d, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-2 border-t border-[#EDE5D4] pt-3 sm:grid-cols-3">
              <Input
                label="Area"
                value={d.area}
                onChange={(e) => {
                  const next = [...form.defaultDeliveryAreas];
                  next[idx] = { ...next[idx], area: e.target.value };
                  setForm({ ...form, defaultDeliveryAreas: next });
                }}
              />
              <Input
                label="Fee (ETB)"
                type="number"
                value={d.fee}
                onChange={(e) => {
                  const next = [...form.defaultDeliveryAreas];
                  next[idx] = { ...next[idx], fee: Number(e.target.value) };
                  setForm({ ...form, defaultDeliveryAreas: next });
                }}
              />
              <Input
                label="Est. days"
                type="number"
                value={d.estimatedDays}
                onChange={(e) => {
                  const next = [...form.defaultDeliveryAreas];
                  next[idx] = { ...next[idx], estimatedDays: Number(e.target.value) };
                  setForm({ ...form, defaultDeliveryAreas: next });
                }}
              />
            </div>
          ))}
        </Card>

        <Card className="space-y-3">
          <label className="flex min-h-[44px] items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={form.vacationEnabled}
              onChange={(e) => setForm({ ...form, vacationEnabled: e.target.checked })}
              className="h-5 w-5"
            />
            Enable vacation mode
          </label>
          {form.vacationEnabled && (
            <Input
              label="Vacation message"
              value={form.vacationMessage}
              onChange={(e) => setForm({ ...form, vacationMessage: e.target.value })}
            />
          )}
        </Card>

        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save shop settings'}
        </Button>
      </form>
    </div>
  );
}
