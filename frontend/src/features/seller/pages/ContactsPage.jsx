import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { sellerApi } from '../api';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Select,
  Table,
  TableSkeleton,
} from '../../../shared/components';

export default function ContactsPage() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: '',
    role: 'designer',
    phone: '',
    specialty: '',
    notes: '',
  });

  const load = () => {
    setLoading(true);
    sellerApi
      .getContacts()
      .then((res) => setContacts(res.data || []))
      .catch(() => setContacts([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await sellerApi.createContact(form);
      toast.success('Contact saved');
      setForm({ name: '', role: 'designer', phone: '', specialty: '', notes: '' });
      load();
    } catch (err) {
      toast.error(err.message || 'Could not save contact');
    }
  };

  const handleDelete = async (id) => {
    try {
      await sellerApi.deleteContact(id);
      toast.success('Contact removed');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Designer & tailor contacts"
        subtitle="Private contact directory for your custom-order collaborators. They have no platform accounts."
      />

      <Card>
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Input label="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Select
            label="Role"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            options={[
              { value: 'designer', label: 'Designer' },
              { value: 'tailor', label: 'Tailor' },
            ]}
          />
          <Input label="Phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="Specialty" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} />
          <div className="sm:col-span-4">
            <Button type="submit">Add contact</Button>
          </div>
        </form>
      </Card>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : contacts.length === 0 ? (
        <EmptyState title="No designer or tailor contacts yet" />
      ) : (
        <Table
          rows={contacts}
          columns={[
            { key: 'name', label: 'Name' },
            {
              key: 'role',
              label: 'Role',
              render: (c) => <Badge tone={c.role === 'designer' ? 'custom' : 'rent'}>{c.role}</Badge>,
            },
            { key: 'phone', label: 'Phone' },
            { key: 'specialty', label: 'Specialty', render: (c) => c.specialty || '—' },
            {
              key: 'action',
              label: 'Action',
              render: (c) => (
                <Button variant="danger" onClick={() => handleDelete(c._id)}>
                  Remove
                </Button>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
