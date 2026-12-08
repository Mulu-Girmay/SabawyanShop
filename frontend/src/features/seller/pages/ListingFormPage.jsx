import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { catalogApi } from '../../catalog/api';
import { sellerApi } from '../api';
import {
  Button,
  Card,
  FormSkeleton,
  ImageUploader,
  Input,
  PageHeader,
  Select,
} from '../../../shared/components';

export default function ListingFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    titleAm: '',
    description: '',
    story: '',
    mode: 'sale',
    price: '',
    quantity: '1',
    categoryId: '',
    cultures: '',
    regions: '',
    occasions: '',
    condition: 'new',
    material: '',
    handmade: true,
    restricted: false,
    customDesignEligible: false,
    dailyRate: '',
    deposit: '',
    lateFeePerDay: '',
    bufferDays: '1',
  });
  const [images, setImages] = useState([]);

  useEffect(() => {
    catalogApi.getCategories({ flat: true }).then((res) => setCategories(res.data || [])).catch(() => {});
    if (isEdit) {
      catalogApi
        .getListing(id)
        .then((res) => {
          const d = res.data;
          setForm({
            title: d.title || '',
            titleAm: d.titleAm || '',
            description: d.description || '',
            story: d.story || '',
            mode: d.mode || 'sale',
            price: d.price ?? '',
            quantity: String(d.quantity ?? 1),
            categoryId: d.categoryId?._id || d.categoryId || '',
            cultures: (d.cultures || []).join(', '),
            regions: (d.regions || []).join(', '),
            occasions: (d.occasions || []).join(', '),
            condition: d.condition || 'new',
            material: d.material || '',
            handmade: d.handmade !== false,
            restricted: Boolean(d.restricted),
            customDesignEligible: Boolean(d.customDesignEligible),
            dailyRate: d.rentalTerms?.dailyRate ?? '',
            deposit: d.rentalTerms?.deposit ?? '',
            lateFeePerDay: d.rentalTerms?.lateFeePerDay ?? '',
            bufferDays: String(d.rentalTerms?.bufferDays ?? 1),
          });
          setImages(d.images || []);
        })
        .catch(() => toast.error('Listing not found'))
        .finally(() => setLoading(false));
    }
  }, [id, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (images.length === 0) {
      return toast.error('Please add at least one listing image');
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        titleAm: form.titleAm,
        description: form.description,
        story: form.story,
        mode: form.mode,
        price: Number(form.price) || 0,
        quantity: Number(form.quantity) || 1,
        categoryId: form.categoryId || null,
        cultures: form.cultures.split(',').map((s) => s.trim()).filter(Boolean),
        regions: form.regions.split(',').map((s) => s.trim()).filter(Boolean),
        occasions: form.occasions.split(',').map((s) => s.trim()).filter(Boolean),
        condition: form.condition,
        material: form.material,
        handmade: form.handmade,
        restricted: form.restricted,
        customDesignEligible: form.customDesignEligible,
        images,
        conditionPhotos: images,
      };

      if (form.mode === 'rent' || form.mode === 'both') {
        payload.rentalTerms = {
          dailyRate: Number(form.dailyRate) || 0,
          deposit: Number(form.deposit) || 0,
          lateFeePerDay: Number(form.lateFeePerDay) || 0,
          bufferDays: Number(form.bufferDays) || 0,
        };
      }

      if (isEdit) {
        await sellerApi.updateListing(id, payload);
        toast.success('Listing updated');
      } else {
        await sellerApi.createListing(payload);
        toast.success('Listing created');
      }
      navigate('/seller/listings');
    } catch (err) {
      toast.error(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <FormSkeleton />;

  const showSale = form.mode === 'sale' || form.mode === 'both';
  const showRent = form.mode === 'rent' || form.mode === 'both';

  return (
    <div>
      <PageHeader
        title={isEdit ? 'Edit listing' : 'Create listing'}
        subtitle="Configure cultural attributes, sale or rental terms, and photos."
      />

      <form onSubmit={handleSubmit} className="space-y-6 pb-20">
        <Card className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Title (English)" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <Input label="Title (Amharic / አማርኛ)" value={form.titleAm} onChange={(e) => setForm({ ...form, titleAm: e.target.value })} />
            <Select
              label="Listing mode"
              value={form.mode}
              onChange={(e) => setForm({ ...form, mode: e.target.value })}
              options={[
                { value: 'sale', label: 'For sale only' },
                { value: 'rent', label: 'For rent only' },
                { value: 'both', label: 'Sale and rent' },
              ]}
            />
            <Select
              label="Category"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name?.en}</option>
              ))}
            </Select>
          </div>

          <div>
            <label htmlFor="lf-desc" className="mb-1.5 block text-xs font-semibold">Description</label>
            <textarea
              id="lf-desc"
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-[8px] border border-[#DDD6C5] bg-white p-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="lf-story" className="mb-1.5 block text-xs font-semibold">Cultural story / significance</label>
            <textarea
              id="lf-story"
              rows={3}
              value={form.story}
              onChange={(e) => setForm({ ...form, story: e.target.value })}
              className="w-full rounded-[8px] border border-[#DDD6C5] bg-white p-3 text-sm"
            />
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Pricing &amp; terms</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {showSale && (
              <>
                <Input label="Sale price (ETB)" type="number" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
                <Input label="Stock quantity" type="number" min={0} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
              </>
            )}
            <Select
              label="Condition"
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value })}
              options={[
                { value: 'new', label: 'New' },
                { value: 'like_new', label: 'Like new' },
                { value: 'good', label: 'Good' },
                { value: 'fair', label: 'Fair' },
              ]}
            />
          </div>

          {showRent && (
            <div className="grid grid-cols-1 gap-4 border-t border-[#EDE5D4] pt-4 sm:grid-cols-4">
              <Input label="Daily rate (ETB)" type="number" required value={form.dailyRate} onChange={(e) => setForm({ ...form, dailyRate: e.target.value })} />
              <Input label="Security deposit (ETB)" type="number" required value={form.deposit} onChange={(e) => setForm({ ...form, deposit: e.target.value })} />
              <Input label="Late fee / day (ETB)" type="number" value={form.lateFeePerDay} onChange={(e) => setForm({ ...form, lateFeePerDay: e.target.value })} />
              <Input label="Buffer days" type="number" value={form.bufferDays} onChange={(e) => setForm({ ...form, bufferDays: e.target.value })} />
            </div>
          )}
        </Card>

        <Card className="space-y-4">
          <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Cultural attributes &amp; photos</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input label="Cultures (comma separated)" value={form.cultures} onChange={(e) => setForm({ ...form, cultures: e.target.value })} placeholder="Amhara, Oromo, Tigray" />
            <Input label="Regions" value={form.regions} onChange={(e) => setForm({ ...form, regions: e.target.value })} />
            <Input label="Occasions" value={form.occasions} onChange={(e) => setForm({ ...form, occasions: e.target.value })} placeholder="Wedding, Timket" />
          </div>
          <div className="flex flex-wrap gap-6 text-sm">
            <label className="flex min-h-[44px] items-center gap-2">
              <input type="checkbox" checked={form.handmade} onChange={(e) => setForm({ ...form, handmade: e.target.checked })} className="h-5 w-5" />
              Handmade
            </label>
            <label className="flex min-h-[44px] items-center gap-2">
              <input type="checkbox" checked={form.customDesignEligible} onChange={(e) => setForm({ ...form, customDesignEligible: e.target.checked })} className="h-5 w-5" />
              Accept custom version requests
            </label>
            <label className="flex min-h-[44px] items-center gap-2">
              <input type="checkbox" checked={form.restricted} onChange={(e) => setForm({ ...form, restricted: e.target.checked })} className="h-5 w-5" />
              Sacred / heritage restricted item
            </label>
          </div>
          <ImageUploader label="Listing & condition photos" images={images} onChange={setImages} />
        </Card>

        {/* Sticky save bar */}
        <div className="sticky bottom-4 flex justify-end gap-3 rounded-[12px] border border-[#DDD6C5] bg-white p-4">
          <Button variant="outline" onClick={() => navigate('/seller/listings')}>Cancel</Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Update listing' : 'Publish listing'}
          </Button>
        </div>
      </form>
    </div>
  );
}
