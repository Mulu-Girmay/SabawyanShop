import { io } from 'socket.io-client';

const WS_URL = import.meta.env.VITE_WS_URL || undefined;

class SocketClient {
  socket = null;

  connect(token) {
    if (this.socket?.connected) return;
    this.socket = io(WS_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
  }

  disconnect() {
    this.socket?.disconnect();
    this.socket = null;
  }

  on(event, cb) { this.socket?.on(event, cb); }
  off(event, cb) { this.socket?.off(event, cb); }
  emit(event, data) { this.socket?.emit(event, data); }
}

export const socketClient = new SocketClient();
