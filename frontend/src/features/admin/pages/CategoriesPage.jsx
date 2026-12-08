import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { catalogApi } from '../../catalog/api';
import { adminApi } from '../api';
import {
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  CardListSkeleton,
  Tabs,
} from '../../../shared/components';

const TABS = [
  { id: 'categories', label: 'Categories' },
  { id: 'cultures', label: 'Cultures' },
  { id: 'regions', label: 'Regions' },
  { id: 'occasions', label: 'Occasions' },
];

export default function CategoriesPage() {
  const [tab, setTab] = useState('categories');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nameEn, setNameEn] = useState('');
  const [nameAm, setNameAm] = useState('');
  const [slug, setSlug] = useState('');

  const load = () => {
    setLoading(true);
    const fetcher =
      tab === 'categories'
        ? catalogApi.getCategories({ flat: true })
        : tab === 'cultures'
          ? catalogApi.getCultures()
          : tab === 'regions'
            ? catalogApi.getRegions()
            : catalogApi.getOccasions();

    fetcher
      .then((res) => setItems(res.data || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [tab]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: { en: nameEn, am: nameAm },
        slug: slug || nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      };
      if (tab === 'categories') await adminApi.createCategory(payload);
      else await adminApi.createTaxonomy(tab, payload);
      toast.success('Added');
      setNameEn('');
      setNameAm('');
      setSlug('');
      load();
    } catch (err) {
      toast.error(err.message || 'Could not add item');
    }
  };

  return (
    <div>
      <PageHeader
        title="Categories & attributes"
        subtitle="Manage hierarchical categories, cultures, regions, and occasions without code changes."
      />

      <Tabs tabs={TABS} active={tab} onChange={setTab} />

      <Card className="mb-6">
        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Input label="Name (English)" required value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
          <Input label="Name (Amharic)" value={nameAm} onChange={(e) => setNameAm(e.target.value)} />
          <Input label="Slug (optional)" value={slug} onChange={(e) => setSlug(e.target.value)} />
          <div className="flex items-end">
            <Button type="submit" className="w-full">Add {tab.slice(0, -1)}</Button>
          </div>
        </form>
      </Card>

      {loading ? (
        <CardListSkeleton rows={6} variant="grid" />
      ) : items.length === 0 ? (
        <EmptyState title={`No ${tab} yet`} />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Card key={item._id} className="flex items-center justify-between text-sm">
              <div>
                <p className="font-semibold text-[#1C2230]">{item.name?.en}</p>
                {item.name?.am && <p className="text-xs text-[#4A4F5B]">{item.name.am}</p>}
              </div>
              <span className="text-xs text-[#4A4F5B]">{item.slug}</span>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
