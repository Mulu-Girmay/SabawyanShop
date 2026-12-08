import { useEffect } from 'react';
import { socketClient } from '../../shared/realtime/socketClient';
import { useSelector } from 'react-redux';

export default function SocketProvider({ children }) {
  const token = useSelector((s) => s.auth.token);

  useEffect(() => {
    if (token) socketClient.connect(token);
    return () => { socketClient.disconnect(); };
  }, [token]);

  return <>{children}</>;
}
