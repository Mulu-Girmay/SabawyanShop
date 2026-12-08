import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useFormik } from 'formik';
import toast from 'react-hot-toast';
import { catalogApi } from '../../catalog/api';
import { sellerApi } from '../api';
import {
  Button,
  Card,
  FormErrorBanner,
  FormSkeleton,
  ImageUploader,
  Input,
  PageHeader,
  Select,
} from '../../../shared/components';
import { listingSchema } from '../../../shared/validation/schemas';
import { applyFormikApiError } from '../../../shared/utils/errorMessages';

export default function ListingFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [images, setImages] = useState([]);
  const [imageError, setImageError] = useState('');
  const [serverFieldErrors, setServerFieldErrors] = useState({});

  const formik = useFormik({
    initialValues: {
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
    },
    validationSchema: listingSchema,
    onSubmit: async (values, { setSubmitting, setErrors, setStatus }) => {
      setStatus('');
      setServerFieldErrors({});
      if (images.length === 0) {
        setImageError('Please add at least one listing image');
        toast.error('Please add at least one listing image');
        setSubmitting(false);
        return;
      }
      setImageError('');
      try {
        const payload = {
          title: values.title,
          titleAm: values.titleAm,
          description: values.description,
          story: values.story,
          mode: values.mode,
          price: Number(values.price) || 0,
          quantity: Number(values.quantity) || 1,
          categoryId: values.categoryId || null,
          cultures: values.cultures.split(',').map((s) => s.trim()).filter(Boolean),
          regions: values.regions.split(',').map((s) => s.trim()).filter(Boolean),
          occasions: values.occasions.split(',').map((s) => s.trim()).filter(Boolean),
          condition: values.condition,
          material: values.material,
          handmade: values.handmade,
          restricted: values.restricted,
          customDesignEligible: values.customDesignEligible,
          images,
          conditionPhotos: images,
        };

        if (values.mode === 'rent' || values.mode === 'both') {
          payload.rentalTerms = {
            dailyRate: Number(values.dailyRate) || 0,
            deposit: Number(values.deposit) || 0,
            lateFeePerDay: Number(values.lateFeePerDay) || 0,
            bufferDays: Number(values.bufferDays) || 0,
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
        const msg = applyFormikApiError(err, { setErrors, setStatus }, 'Could not save listing');
        if (err?.fieldErrors) setServerFieldErrors(err.fieldErrors);
        toast.error(msg);
      } finally {
        setSubmitting(false);
      }
    },
  });

  useEffect(() => {
    catalogApi.getCategories({ flat: true }).then((res) => setCategories(res.data || [])).catch(() => {});
    if (isEdit) {
      catalogApi
        .getListing(id)
        .then((res) => {
          const d = res.data;
          formik.setValues({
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

  if (loading) return <FormSkeleton />;

  const showSale = formik.values.mode === 'sale' || formik.values.mode === 'both';
  const showRent = formik.values.mode === 'rent' || formik.values.mode === 'both';

  return (
    <div>
      <PageHeader
        title={isEdit ? 'Edit listing' : 'Create listing'}
        subtitle="Configure cultural attributes, sale or rental terms, and photos."
      />

      <FormErrorBanner error={formik.status} fieldErrors={serverFieldErrors} className="mb-4" />

      <form onSubmit={formik.handleSubmit} noValidate className="space-y-6 pb-20">
        <Card className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Title (English)"
              name="title"
              value={formik.values.title}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.title && formik.errors.title}
            />
            <Input
              label="Title (Amharic / አማርኛ)"
              name="titleAm"
              value={formik.values.titleAm}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.titleAm && formik.errors.titleAm}
            />
            <Select
              label="Listing mode"
              name="mode"
              value={formik.values.mode}
              onChange={formik.handleChange}
              options={[
                { value: 'sale', label: 'For sale only' },
                { value: 'rent', label: 'For rent only' },
                { value: 'both', label: 'Sale and rent' },
              ]}
            />
            <Select
              label="Category"
              name="categoryId"
              value={formik.values.categoryId}
              onChange={formik.handleChange}
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name?.en}</option>
              ))}
            </Select>
          </div>

          <Input
            label="Description"
            as="textarea"
            name="description"
            rows={3}
            value={formik.values.description}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.description && formik.errors.description}
          />

          <Input
            label="Cultural story / significance"
            as="textarea"
            name="story"
            rows={3}
            value={formik.values.story}
            onChange={formik.handleChange}
          />
        </Card>

        <Card className="space-y-4">
          <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Pricing &amp; terms</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {showSale && (
              <>
                <Input
                  label="Sale price (ETB)"
                  name="price"
                  type="number"
                  value={formik.values.price}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.price && formik.errors.price}
                />
                <Input
                  label="Stock quantity"
                  name="quantity"
                  type="number"
                  min={0}
                  value={formik.values.quantity}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.quantity && formik.errors.quantity}
                />
              </>
            )}
            <Select
              label="Condition"
              name="condition"
              value={formik.values.condition}
              onChange={formik.handleChange}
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
              <Input
                label="Daily rate (ETB)"
                name="dailyRate"
                type="number"
                value={formik.values.dailyRate}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.dailyRate && formik.errors.dailyRate}
              />
              <Input
                label="Security deposit (ETB)"
                name="deposit"
                type="number"
                value={formik.values.deposit}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.deposit && formik.errors.deposit}
              />
              <Input
                label="Late fee / day (ETB)"
                name="lateFeePerDay"
                type="number"
                value={formik.values.lateFeePerDay}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.lateFeePerDay && formik.errors.lateFeePerDay}
              />
              <Input
                label="Buffer days"
                name="bufferDays"
                type="number"
                value={formik.values.bufferDays}
                onChange={formik.handleChange}
              />
            </div>
          )}
        </Card>

        <Card className="space-y-4">
          <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Cultural attributes &amp; photos</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Cultures (comma separated)"
              name="cultures"
              value={formik.values.cultures}
              onChange={formik.handleChange}
              placeholder="Amhara, Oromo, Tigray"
            />
            <Input
              label="Regions"
              name="regions"
              value={formik.values.regions}
              onChange={formik.handleChange}
            />
            <Input
              label="Occasions"
              name="occasions"
              value={formik.values.occasions}
              onChange={formik.handleChange}
              placeholder="Wedding, Timket"
            />
          </div>
          <div className="flex flex-wrap gap-6 text-sm">
            <label className="flex min-h-[44px] items-center gap-2">
              <input
                type="checkbox"
                name="handmade"
                checked={formik.values.handmade}
                onChange={formik.handleChange}
                className="h-5 w-5"
              />
              Handmade
            </label>
            <label className="flex min-h-[44px] items-center gap-2">
              <input
                type="checkbox"
                name="customDesignEligible"
                checked={formik.values.customDesignEligible}
                onChange={formik.handleChange}
                className="h-5 w-5"
              />
              Accept custom version requests
            </label>
            <label className="flex min-h-[44px] items-center gap-2">
              <input
                type="checkbox"
                name="restricted"
                checked={formik.values.restricted}
                onChange={formik.handleChange}
                className="h-5 w-5"
              />
              Sacred / heritage restricted item
            </label>
          </div>
          <ImageUploader
            label="Listing & condition photos"
            images={images}
            onChange={(next) => {
              setImages(next);
              setImageError('');
            }}
          />
          {imageError && (
            <p role="alert" className="text-xs font-medium text-[#B3433F]">
              {imageError}
            </p>
          )}
        </Card>

        {/* Sticky save bar */}
        <div className="sticky bottom-4 flex justify-end gap-3 rounded-[12px] border border-[#DDD6C5] bg-white p-4">
          <Button variant="outline" onClick={() => navigate('/seller/listings')}>Cancel</Button>
          <Button type="submit" disabled={formik.isSubmitting}>
            {formik.isSubmitting ? 'Saving...' : isEdit ? 'Update listing' : 'Publish listing'}
          </Button>
        </div>
      </form>
    </div>
  );
}
