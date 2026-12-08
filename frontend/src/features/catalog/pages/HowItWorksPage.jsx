import { Link } from 'react-router-dom';
import { Badge, Card, PageHeader } from '../../../shared/components';

export default function HowItWorksPage() {
  const flows = [
    {
      tone: 'buy',
      badge: 'Buy',
      title: 'Buying cultural items',
      steps: [
        'Search and filter by category, culture, region, or occasion in English or Amharic.',
        'Check out across multiple sellers in one cart; each seller receives a dedicated sub-order.',
        'Settle directly with the seller (Cash, Bank transfer, Telebirr, or Remittance) and click "I have paid".',
        'Confirm delivery once your order arrives.',
      ],
    },
    {
      tone: 'rent',
      badge: 'Rent',
      title: 'Renting for events',
      steps: [
        'Choose available event dates on the listing calendar.',
        'Review daily rate and refundable security deposit.',
        'Record handover and return photos with the seller.',
        'Seller inspects within 48 hours and updates deposit status.',
      ],
    },
    {
      tone: 'custom',
      badge: 'Custom',
      title: 'Made-to-order clothing',
      steps: [
        'Submit a brief with reference images, event date, and measurements.',
        'Review designer sketches shared by the seller and approve the design.',
        'Accept the itemized quote and confirm the deposit before production starts.',
        'Follow tailoring progress photos through fitting and delivery.',
      ],
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="How Sabawyan Works"
        subtitle="Buying, renting, and commissioning Ethiopian cultural goods from verified sellers."
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {flows.map((f) => (
          <Card key={f.badge} className="space-y-3">
            <Badge tone={f.tone}>{f.badge}</Badge>
            <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">{f.title}</h2>
            <ol className="list-decimal space-y-2 pl-4 text-sm text-[#4A4F5B]">
              {f.steps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ol>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/shop"
          className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-5 text-sm font-semibold text-white"
        >
          Browse catalog
        </Link>
        <Link
          to="/seller/apply"
          className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#1F2F5C] bg-white px-5 text-sm font-semibold text-[#1F2F5C]"
        >
          Apply as a seller
        </Link>
      </div>
    </div>
  );
}
