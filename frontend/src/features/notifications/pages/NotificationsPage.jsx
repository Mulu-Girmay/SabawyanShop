import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { notificationsApi } from '../api';
import { Button, Card, CardListSkeleton, EmptyState, PageHeader } from '../../../shared/components';
import { formatDate } from '../../../shared/utils/formatters';

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    notificationsApi
      .getNotifications()
      .then((res) => setItems(res.data || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const markAll = async () => {
    await notificationsApi.markAllAsRead();
    toast.success('All marked read');
    load();
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        actions={<Button variant="outline" onClick={markAll}>Mark all read</Button>}
      />
      {loading ? (
        <CardListSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState title="No notifications yet" />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Card key={n._id} className={n.read ? '' : 'border-[#3B5B92] bg-[#E3E9F4]/40'}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-[#1C2230]">{n.title}</p>
                  <p className="mt-1 text-sm text-[#4A4F5B]">{n.message}</p>
                  <p className="mt-1 text-xs text-[#4A4F5B]">{formatDate(n.createdAt)}</p>
                </div>
                {!n.read && (
                  <Button onClick={() => notificationsApi.markAsRead(n._id).then(load)}>
                    Mark read
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
