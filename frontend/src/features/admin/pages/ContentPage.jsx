import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../api';
import { catalogApi } from '../../catalog/api';
import {
  Badge,
  Button,
  EmptyState,
  Input,
  PageHeader,
  Select,
  SidePanel,
  Table,
  TableSkeleton,
  Tabs,
} from '../../../shared/components';

export default function ContentPage() {
  const [tab, setTab] = useState('collections');
  const [collections, setCollections] = useState([]);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);

  const [panelOpen, setPanelOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [colForm, setColForm] = useState({
    slug: '',
    titleEn: '',
    titleAm: '',
    descriptionEn: '',
    descriptionAm: '',
    bannerImage: '',
    isActive: true,
  });
  const [docForm, setDocForm] = useState({
    slug: '',
    type: 'policy',
    titleEn: '',
    titleAm: '',
    bodyEn: '',
    bodyAm: '',
    isPublished: true,
  });
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      catalogApi.getCollections().catch(() => ({ data: [] })),
      catalogApi.getContent({}).catch(() => ({ data: [] })),
    ])
      .then(([cRes, aRes]) => {
        setCollections(cRes.data || []);
        setArticles(aRes.data || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setEditingId(null);
    if (tab === 'collections') {
      setColForm({
        slug: '',
        titleEn: '',
        titleAm: '',
        descriptionEn: '',
        descriptionAm: '',
        bannerImage: '',
        isActive: true,
      });
    } else {
      setDocForm({
        slug: '',
        type: 'policy',
        titleEn: '',
        titleAm: '',
        bodyEn: '',
        bodyAm: '',
        isPublished: true,
      });
    }
    setPanelOpen(true);
  };

  const openEditCollection = (c) => {
    setEditingId(c._id);
    setColForm({
      slug: c.slug || '',
      titleEn: c.title?.en || c.title || '',
      titleAm: c.title?.am || '',
      descriptionEn: c.description?.en || c.description || '',
      descriptionAm: c.description?.am || '',
      bannerImage: c.bannerImage || '',
      isActive: c.isActive !== false,
    });
    setPanelOpen(true);
  };

  const openEditArticle = (d) => {
    setEditingId(d._id);
    setDocForm({
      slug: d.slug || '',
      type: d.type || 'policy',
      titleEn: d.title?.en || d.title || '',
      titleAm: d.title?.am || '',
      bodyEn: d.body?.en || d.body || '',
      bodyAm: d.body?.am || '',
      isPublished: d.isPublished !== false,
    });
    setPanelOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (tab === 'collections') {
        await adminApi.upsertCollection(
          {
            slug: colForm.slug.trim(),
            title: { en: colForm.titleEn.trim(), am: colForm.titleAm.trim() },
            description: { en: colForm.descriptionEn.trim(), am: colForm.descriptionAm.trim() },
            bannerImage: colForm.bannerImage.trim(),
            isActive: colForm.isActive,
          },
          editingId,
        );
        toast.success(editingId ? 'Collection updated' : 'Collection created');
      } else {
        await adminApi.upsertContent(
          {
            slug: docForm.slug.trim(),
            type: docForm.type,
            title: { en: docForm.titleEn.trim(), am: docForm.titleAm.trim() },
            body: { en: docForm.bodyEn.trim(), am: docForm.bodyAm.trim() },
            isPublished: docForm.isPublished,
          },
          editingId,
        );
        toast.success(editingId ? 'Content page updated' : 'Content page created');
      }
      setPanelOpen(false);
      load();
    } catch (err) {
      toast.error(err.message || 'Could not save changes');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Content & curated collections"
        subtitle="Manage seasonal cultural collections, FAQ articles, and policy pages in English and Amharic."
        actions={
          <Button onClick={openNew}>
            {tab === 'collections' ? 'New collection' : 'New content page'}
          </Button>
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'collections', label: `Curated collections (${collections.length})` },
          { key: 'articles', label: `FAQ & policy pages (${articles.length})` },
        ]}
      />

      {loading ? (
        <TableSkeleton rows={4} />
      ) : tab === 'collections' ? (
        collections.length === 0 ? (
          <EmptyState
            title="No collections yet"
            body="Create curated cultural collections such as Meskel, Timket, or Bridal Kemis."
            action={<Button onClick={openNew}>New collection</Button>}
          />
        ) : (
          <Table
            rows={collections}
            columns={[
              {
                key: 'title',
                header: 'Collection',
                render: (c) => (
                  <div>
                    <p className="font-semibold text-[#1F2F5C]">{c.title?.en || c.title}</p>
                    {c.title?.am && <p className="text-xs text-[#4A4F5B]">{c.title.am}</p>}
                  </div>
                ),
              },
              { key: 'slug', header: 'Slug', render: (c) => <code>/collections/{c.slug}</code> },
              {
                key: 'status',
                header: 'Status',
                render: (c) => (
                  <Badge tone={c.isActive !== false ? 'success' : 'neutral'}>
                    {c.isActive !== false ? 'Active' : 'Hidden'}
                  </Badge>
                ),
              },
              {
                key: 'action',
                header: 'Edit',
                render: (c) => (
                  <Button variant="secondary" size="sm" onClick={() => openEditCollection(c)}>
                    Edit
                  </Button>
                ),
              },
            ]}
          />
        )
      ) : articles.length === 0 ? (
        <EmptyState
          title="No help or policy pages yet"
          body="Publish bilingual FAQs, rental policies, and custom-order guidelines."
          action={<Button onClick={openNew}>New content page</Button>}
        />
      ) : (
        <Table
          rows={articles}
          columns={[
            {
              key: 'title',
              header: 'Title',
              render: (d) => (
                <div>
                  <p className="font-semibold text-[#1F2F5C]">{d.title?.en || d.title}</p>
                  {d.title?.am && <p className="text-xs text-[#4A4F5B]">{d.title.am}</p>}
                </div>
              ),
            },
            { key: 'type', header: 'Type', render: (d) => <Badge tone="neutral">{d.type || 'policy'}</Badge> },
            { key: 'slug', header: 'Slug', render: (d) => <code>/help/{d.slug}</code> },
            {
              key: 'action',
              header: 'Edit',
              render: (d) => (
                <Button variant="secondary" size="sm" onClick={() => openEditArticle(d)}>
                  Edit
                </Button>
              ),
            },
          ]}
        />
      )}

      <SidePanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        title={
          tab === 'collections'
            ? editingId
              ? 'Edit collection'
              : 'New collection'
            : editingId
              ? 'Edit content page'
              : 'New content page'
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          {tab === 'collections' ? (
            <>
              <Input
                label="URL slug"
                placeholder="e.g. timket-collection"
                value={colForm.slug}
                onChange={(e) => setColForm((f) => ({ ...f, slug: e.target.value }))}
                required
              />
              <Input
                label="Title (English)"
                value={colForm.titleEn}
                onChange={(e) => setColForm((f) => ({ ...f, titleEn: e.target.value }))}
                required
              />
              <Input
                label="Title (Amharic)"
                value={colForm.titleAm}
                onChange={(e) => setColForm((f) => ({ ...f, titleAm: e.target.value }))}
              />
              <Input
                label="Description (English)"
                as="textarea"
                rows={3}
                value={colForm.descriptionEn}
                onChange={(e) => setColForm((f) => ({ ...f, descriptionEn: e.target.value }))}
              />
              <Input
                label="Description (Amharic)"
                as="textarea"
                rows={3}
                value={colForm.descriptionAm}
                onChange={(e) => setColForm((f) => ({ ...f, descriptionAm: e.target.value }))}
              />
              <Input
                label="Banner image URL"
                placeholder="https://..."
                value={colForm.bannerImage}
                onChange={(e) => setColForm((f) => ({ ...f, bannerImage: e.target.value }))}
              />
              <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#1C2230]">
                <input
                  type="checkbox"
                  checked={colForm.isActive}
                  onChange={(e) => setColForm((f) => ({ ...f, isActive: e.target.checked }))}
                  className="h-4 w-4 accent-[#1F2F5C]"
                />
                Visible on storefront
              </label>
            </>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="URL slug"
                  placeholder="rental-policy"
                  value={docForm.slug}
                  onChange={(e) => setDocForm((f) => ({ ...f, slug: e.target.value }))}
                  required
                />
                <Select
                  label="Content type"
                  value={docForm.type}
                  onChange={(e) => setDocForm((f) => ({ ...f, type: e.target.value }))}
                  options={[
                    { value: 'policy', label: 'Policy' },
                    { value: 'faq', label: 'FAQ' },
                    { value: 'banner', label: 'Announcement' },
                    { value: 'guide', label: 'Cultural guide' },
                  ]}
                />
              </div>
              <Input
                label="Title (English)"
                value={docForm.titleEn}
                onChange={(e) => setDocForm((f) => ({ ...f, titleEn: e.target.value }))}
                required
              />
              <Input
                label="Title (Amharic)"
                value={docForm.titleAm}
                onChange={(e) => setDocForm((f) => ({ ...f, titleAm: e.target.value }))}
              />
              <Input
                label="Body (English)"
                as="textarea"
                rows={5}
                value={docForm.bodyEn}
                onChange={(e) => setDocForm((f) => ({ ...f, bodyEn: e.target.value }))}
                required
              />
              <Input
                label="Body (Amharic)"
                as="textarea"
                rows={5}
                value={docForm.bodyAm}
                onChange={(e) => setDocForm((f) => ({ ...f, bodyAm: e.target.value }))}
              />
              <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#1C2230]">
                <input
                  type="checkbox"
                  checked={docForm.isPublished}
                  onChange={(e) => setDocForm((f) => ({ ...f, isPublished: e.target.checked }))}
                  className="h-4 w-4 accent-[#1F2F5C]"
                />
                Published
              </label>
            </>
          )}
          <Button type="submit" disabled={saving} className="w-full">
            {saving ? 'Saving...' : 'Save changes'}
          </Button>
        </form>
      </SidePanel>
    </div>
  );
}
