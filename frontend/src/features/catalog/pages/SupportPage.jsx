import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { chatApi } from '../../chat/api';
import { Button, Card, Input, PageHeader, Select } from '../../../shared/components';

export default function SupportPage() {
  const token = useSelector((s) => s.auth.token);
  const navigate = useNavigate();
  const [topic, setTopic] = useState('order');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return toast.error('Please describe your issue');
    setSubmitting(true);
    try {
      if (token) {
        const convRes = await chatApi.createOrGetConversation({ type: 'support' });
        await chatApi.sendMessage(convRes.data._id, {
          content: `[${topic}] ${subject ? `${subject}: ` : ''}${message}`,
        });
        toast.success('Support thread opened');
        navigate(`/messages/${convRes.data._id}`);
      } else {
        toast.success('Request received. Log in to track support replies.');
        setSubject('');
        setMessage('');
      }
    } catch (err) {
      toast.error(err.message || 'Could not submit support request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Support & report a problem"
        subtitle="Contact the Sabawyan team for order, rental, or safety assistance."
      />

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            options={[
              { value: 'order', label: 'Order or payment issue' },
              { value: 'rental', label: 'Rental or deposit issue' },
              { value: 'custom', label: 'Custom order issue' },
              { value: 'report', label: 'Report listing or user' },
              { value: 'other', label: 'Other inquiry' },
            ]}
          />
          <Input
            label="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Brief summary"
          />
          <div>
            <label htmlFor="sup-msg" className="mb-1.5 block text-xs font-semibold text-[#1C2230]">
              Details
            </label>
            <textarea
              id="sup-msg"
              rows={5}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe what happened..."
              className="w-full rounded-[8px] border border-[#DDD6C5] bg-white p-3 text-sm"
            />
          </div>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit support request'}
          </Button>
        </form>
      </Card>
    </div>
  );
}

