import { io } from 'socket.io-client';
import { getToken } from './api.js';

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io({ auth: { token: getToken() } });
  }
  return socket;
}

export function resetSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

// Promise 化的 emit（带 ack）
export function emit(event, data) {
  return new Promise((resolve) => {
    getSocket().emit(event, data, resolve);
  });
}
