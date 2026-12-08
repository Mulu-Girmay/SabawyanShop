import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { catalogApi } from '../api';
import { ArticleSkeleton, Card, PageHeader } from '../../../shared/components';

const DEFAULTS = {
  faq: {
    title: 'Frequently Asked Questions',
    body: 'Sabawyan connects buyers, renters, and verified sellers. All payments are settled directly between buyer and seller outside the platform and recorded here.',
  },
  'rental-policy': {
    title: 'Rental & Deposit Policy',
    body: 'Sellers hold agreed security deposits and inspect returned items within 48 hours. Condition photos are taken at handover and return.',
  },
  'custom-order-policy': {
    title: 'Custom Order Policy',
    body: 'Production starts only after quote acceptance and seller confirmation of the deposit. Approved design sketches act as the binding garment specification.',
  },
  terms: {
    title: 'Terms of Service',
    body: 'Sellers must accurately tag cultural origin and declare item age for heritage export compliance.',
  },
  privacy: {
    title: 'Privacy Policy',
    body: 'Identity verification documents are stored encrypted and visible only to authorized platform administrators.',
  },
};

export default function HelpPage() {
  const { slug = 'faq' } = useParams();
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    catalogApi
      .getContentBySlug(slug)
      .then((res) => setDoc(res.data))
      .catch(() => setDoc(null))
      .finally(() => setLoading(false));
  }, [slug]);

  const fallback = DEFAULTS[slug] || DEFAULTS.faq;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title={doc?.title?.en || fallback.title} subtitle="Help & platform policies" />

      <div className="flex flex-wrap gap-2">
        {Object.keys(DEFAULTS).map((key) => (
          <Link
            key={key}
            to={`/help/${key}`}
            className={`inline-flex min-h-[44px] items-center rounded-[8px] border px-3.5 text-xs font-semibold capitalize ${slug === key
              ? 'border-[#1F2F5C] bg-[#E3E9F4] text-[#1F2F5C]'
              : 'border-[#DDD6C5] bg-white text-[#1C2230]'
              }`}
          >
            {key.replace(/-/g, ' ')}
          </Link>
        ))}
      </div>

      {loading ? (
        <ArticleSkeleton />
      ) : (
        <Card className="text-sm leading-relaxed text-[#1C2230]">
          {doc?.body?.en || fallback.body}
        </Card>
      )}
    </div>
  );
}

