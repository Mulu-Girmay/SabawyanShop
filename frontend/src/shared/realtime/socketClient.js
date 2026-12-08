import { io } from 'socket.io-client';

class SocketClient {
  socket = null;

  connect(token) {
    if (this.socket?.connected) return;
    this.socket = io({ auth: { token }, transports: ['websocket'] });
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
