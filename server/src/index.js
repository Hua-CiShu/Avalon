import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import authRouter, { socketAuth } from './auth.js';
import profileRouter from './profile.js';
import { initRooms, listPublicRooms } from './rooms.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CORS_ORIGIN || true },
});

app.use(express.json());
app.use('/api', authRouter);
app.use('/api', profileRouter);
app.get('/api/rooms', (_req, res) => res.json({ rooms: listPublicRooms() }));

// 生产模式：托管前端构建产物
const clientDist = path.resolve(__dirname, '../../client/dist');
app.use(express.static(clientDist));
app.get('*', (_req, res, next) => {
  if (_req.path.startsWith('/api') || _req.path.startsWith('/socket.io')) return next();
  res.sendFile(path.join(clientDist, 'index.html'), (err) => err && next());
});

io.use(socketAuth);
initRooms(io);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Avalon server listening on http://localhost:${PORT}`);
});
