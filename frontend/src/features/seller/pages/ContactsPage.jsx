import { useEffect, useState } from 'react';
import { useFormik } from 'formik';
import toast from 'react-hot-toast';
import { sellerApi } from '../api';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FormErrorBanner,
  Input,
  PageHeader,
  Select,
  Table,
  TableSkeleton,
} from '../../../shared/components';
import { sellerContactSchema } from '../../../shared/validation/schemas';
import { applyFormikApiError } from '../../../shared/utils/errorMessages';

export default function ContactsPage() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [serverFieldErrors, setServerFieldErrors] = useState({});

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

  const formik = useFormik({
    initialValues: {
      name: '',
      role: 'designer',
      phone: '',
      specialty: '',
      notes: '',
    },
    validationSchema: sellerContactSchema,
    onSubmit: async (values, { setSubmitting, setErrors, setStatus, resetForm }) => {
      setStatus('');
      setServerFieldErrors({});
      try {
        await sellerApi.createContact(values);
        toast.success('Contact saved');
        resetForm();
        load();
      } catch (err) {
        const msg = applyFormikApiError(err, { setErrors, setStatus }, 'Could not save contact');
        if (err?.fieldErrors) setServerFieldErrors(err.fieldErrors);
        toast.error(msg);
      } finally {
        setSubmitting(false);
      }
    },
  });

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

      <Card className="space-y-4">
        <FormErrorBanner error={formik.status} fieldErrors={serverFieldErrors} />
        <form onSubmit={formik.handleSubmit} noValidate className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Input
            label="Name"
            name="name"
            value={formik.values.name}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.name && formik.errors.name}
          />
          <Select
            label="Role"
            name="role"
            value={formik.values.role}
            onChange={formik.handleChange}
            options={[
              { value: 'designer', label: 'Designer' },
              { value: 'tailor', label: 'Tailor' },
            ]}
          />
          <Input
            label="Phone"
            name="phone"
            type="tel"
            value={formik.values.phone}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.phone && formik.errors.phone}
            placeholder="+2519..."
          />
          <Input
            label="Specialty"
            name="specialty"
            value={formik.values.specialty}
            onChange={formik.handleChange}
          />
          <div className="sm:col-span-4">
            <Button type="submit" disabled={formik.isSubmitting}>
              {formik.isSubmitting ? 'Saving...' : 'Add contact'}
            </Button>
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
