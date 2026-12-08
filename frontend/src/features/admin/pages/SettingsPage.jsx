import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../api';
import {
  Button,
  Card,
  FormSkeleton,
  Input,
  PageHeader,
} from '../../../shared/components';

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    maintenanceMode: false,
    inspectionWindowHours: 48,
    approvalTimeoutHours: 24,
    overdueDisputeDays: 7,
    depositMinPercent: 30,
    depositMaxPercent: 50,
    includedRevisions: 2,
    maxProductionDays: 60,
    enabledPaymentMethods: ['cash', 'bank_transfer', 'telebirr', 'remittance', 'other'],
  });

  useEffect(() => {
    adminApi
      .getSettings()
      .then((res) => {
        const d = res.data || {};
        setSettings({
          maintenanceMode: Boolean(d.maintenanceMode),
          inspectionWindowHours: d.rentalDefaults?.inspectionWindowHours ?? 48,
          approvalTimeoutHours: d.rentalDefaults?.approvalTimeoutHours ?? 24,
          overdueDisputeDays: d.rentalDefaults?.overdueDisputeDays ?? 7,
          depositMinPercent: d.customOrderPolicy?.depositMinPercent ?? 30,
          depositMaxPercent: d.customOrderPolicy?.depositMaxPercent ?? 50,
          includedRevisions: d.customOrderPolicy?.includedRevisions ?? 2,
          maxProductionDays: d.customOrderPolicy?.maxProductionDays ?? 60,
          enabledPaymentMethods: d.enabledPaymentMethods || ['cash', 'bank_transfer', 'telebirr', 'remittance', 'other'],
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleMethod = (m) => {
    setSettings((prev) => {
      const exists = prev.enabledPaymentMethods.includes(m);
      return {
        ...prev,
        enabledPaymentMethods: exists
          ? prev.enabledPaymentMethods.filter((x) => x !== m)
          : [...prev.enabledPaymentMethods, m],
      };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await Promise.all([
        adminApi.updateSetting('maintenanceMode', settings.maintenanceMode),
        adminApi.updateSetting('enabledPaymentMethods', settings.enabledPaymentMethods),
        adminApi.updateSetting('rentalDefaults', {
          inspectionWindowHours: Number(settings.inspectionWindowHours),
          approvalTimeoutHours: Number(settings.approvalTimeoutHours),
          overdueDisputeDays: Number(settings.overdueDisputeDays),
        }),
        adminApi.updateSetting('customOrderPolicy', {
          depositMinPercent: Number(settings.depositMinPercent),
          depositMaxPercent: Number(settings.depositMaxPercent),
          includedRevisions: Number(settings.includedRevisions),
          maxProductionDays: Number(settings.maxProductionDays),
        }),
      ]);
      toast.success('Platform settings saved');
    } catch (err) {
      toast.error(err.message || 'Could not save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <FormSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform settings"
        subtitle="Configure payment methods, rental policy defaults, custom-order rules, and maintenance mode."
      />

      <form onSubmit={handleSave} className="space-y-6">
        <Card className="space-y-3">
          <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Accepted payment methods</h2>
          <div className="flex flex-wrap gap-4 text-sm">
            {['cash', 'bank_transfer', 'telebirr', 'remittance', 'other'].map((m) => (
              <label key={m} className="flex min-h-[44px] items-center gap-2 capitalize">
                <input
                  type="checkbox"
                  checked={settings.enabledPaymentMethods.includes(m)}
                  onChange={() => toggleMethod(m)}
                  className="h-5 w-5"
                />
                {m.replace(/_/g, ' ')}
              </label>
            ))}
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Rental policy defaults</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Inspection window (hours)"
              type="number"
              value={settings.inspectionWindowHours}
              onChange={(e) => setSettings({ ...settings, inspectionWindowHours: e.target.value })}
            />
            <Input
              label="Approval timeout (hours)"
              type="number"
              value={settings.approvalTimeoutHours}
              onChange={(e) => setSettings({ ...settings, approvalTimeoutHours: e.target.value })}
            />
            <Input
              label="Overdue escalation (days)"
              type="number"
              value={settings.overdueDisputeDays}
              onChange={(e) => setSettings({ ...settings, overdueDisputeDays: e.target.value })}
            />
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Custom-order policy defaults</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <Input
              label="Min deposit (%)"
              type="number"
              value={settings.depositMinPercent}
              onChange={(e) => setSettings({ ...settings, depositMinPercent: e.target.value })}
            />
            <Input
              label="Max deposit (%)"
              type="number"
              value={settings.depositMaxPercent}
              onChange={(e) => setSettings({ ...settings, depositMaxPercent: e.target.value })}
            />
            <Input
              label="Included revisions"
              type="number"
              value={settings.includedRevisions}
              onChange={(e) => setSettings({ ...settings, includedRevisions: e.target.value })}
            />
            <Input
              label="Max production (days)"
              type="number"
              value={settings.maxProductionDays}
              onChange={(e) => setSettings({ ...settings, maxProductionDays: e.target.value })}
            />
          </div>
        </Card>

        <Card>
          <label className="flex min-h-[44px] items-center gap-3 text-sm font-semibold text-[#B3433F]">
            <input
              type="checkbox"
              checked={settings.maintenanceMode}
              onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
              className="h-5 w-5"
            />
            Enable maintenance mode (pauses non-admin API traffic)
          </label>
        </Card>

        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save platform settings'}
        </Button>
      </form>
    </div>
  );
}
