import { useEffect } from 'react';
import { socketClient } from '../realtime/socketClient';

export function useSocket(event, handler) {
  useEffect(() => {
    socketClient.on(event, handler);
    return () => socketClient.off(event, handler);
  }, [event, handler]);
}
