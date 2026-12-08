import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useFormik } from 'formik';
import toast from 'react-hot-toast';
import { chatApi } from '../../chat/api';
import { Button, Card, FormErrorBanner, Input, PageHeader, Select } from '../../../shared/components';
import { supportSchema } from '../../../shared/validation/schemas';
import { applyFormikApiError } from '../../../shared/utils/errorMessages';

export default function SupportPage() {
  const token = useSelector((s) => s.auth.token);
  const navigate = useNavigate();

  const formik = useFormik({
    initialValues: {
      topic: 'order',
      subject: '',
      message: '',
    },
    validationSchema: supportSchema,
    onSubmit: async (values, { setSubmitting, setErrors, setStatus, resetForm }) => {
      setStatus('');
      try {
        if (token) {
          const convRes = await chatApi.createOrGetConversation({ type: 'support' });
          await chatApi.sendMessage(convRes.data._id, {
            content: `[${values.topic}] ${values.subject ? `${values.subject}: ` : ''}${values.message}`,
          });
          toast.success('Support thread opened');
          navigate(`/messages/${convRes.data._id}`);
        } else {
          toast.success('Request received. Log in to track support replies.');
          resetForm();
        }
      } catch (err) {
        applyFormikApiError(err, { setErrors, setStatus }, 'Could not submit support request');
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Support & report a problem"
        subtitle="Contact the Sabawyan team for order, rental, or safety assistance."
      />

      <Card>
        <FormErrorBanner error={formik.status} className="mb-4" />
        <form onSubmit={formik.handleSubmit} noValidate className="space-y-4">
          <Select
            label="Topic"
            name="topic"
            value={formik.values.topic}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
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
            name="subject"
            value={formik.values.subject}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.subject && formik.errors.subject}
            placeholder="Brief summary"
          />
          <Input
            label="Details"
            as="textarea"
            name="message"
            rows={5}
            value={formik.values.message}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.message && formik.errors.message}
            placeholder="Describe what happened..."
          />
          <Button type="submit" disabled={formik.isSubmitting}>
            {formik.isSubmitting ? 'Submitting...' : 'Submit support request'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
