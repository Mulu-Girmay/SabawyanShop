import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { authApi } from '../../features/auth/api';
import { clearCredentials } from '../../features/auth/slice';
import { socketClient } from '../realtime/socketClient';
import Button from './Button';
import Modal from './Modal';

export default function LogoutButton({
  className = '',
  label = 'Log out',
  variant = 'outline',
}) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleConfirm = async () => {
    setLoggingOut(true);
    try {
      await authApi.logout().catch(() => {});
    } finally {
      socketClient.disconnect();
      dispatch(clearCredentials());
      setLoggingOut(false);
      setOpen(false);
      toast.success('Signed out');
      navigate('/login', { replace: true });
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex min-h-[44px] items-center justify-center rounded-[8px] px-3 text-xs font-semibold transition ${
          variant === 'ghost'
            ? 'text-[#4A4F5B] hover:bg-[#EDE5D4]'
            : 'border border-[#DDD6C5] bg-white text-[#1C2230] hover:bg-[#EDE5D4]'
        } ${className}`}
      >
        {label}
      </button>

      <Modal
        open={open}
        onClose={() => !loggingOut && setOpen(false)}
        title="Confirm log out"
        footer={
          <>
            <Button variant="outline" disabled={loggingOut} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" disabled={loggingOut} onClick={handleConfirm}>
              {loggingOut ? 'Logging out...' : 'Log out'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-[#4A4F5B]">
          Are you sure you want to log out of SabawyanShop? You will be redirected to the sign-in page.
        </p>
      </Modal>
    </>
  );
}
