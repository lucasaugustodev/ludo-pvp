import { Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import express from 'express';
import http from 'http';
import { LudoRoom } from './rooms/LudoRoom.js';
import { walletService } from './services/WalletService.js';
import { matchmakingService } from './services/MatchmakingService.js';
import { TIERS } from './config.js';

const app = express();
app.use(express.json());

app.use((_req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  next();
});

app.get('/api/tiers', (_req, res) => res.json(TIERS));

app.get('/api/balance/:playerId', (req, res) => {
  const balance = walletService.getBalance(req.params.playerId);
  res.json({ balance });
});

app.post('/api/queue/find', async (req, res) => {
  try {
    const { playerId, displayName, tier } = req.body;
    const result = await matchmakingService.enqueue(playerId, displayName, tier);
    res.json({ matchId: result.matchId, betAmount: result.tier.betAmount });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(400).json({ error: message });
  }
});

app.post('/api/queue/find/cancel', (req, res) => {
  const { playerId } = req.body;
  matchmakingService.dequeue(playerId);
  res.json({ ok: true });
});

app.get('/api/queue/:tier', (req, res) => {
  const size = matchmakingService.getQueueSize(req.params.tier);
  res.json({ size });
});

const server = http.createServer(app);

const gameServer = new Server({
  transport: new WebSocketTransport({ server }),
});

gameServer.define('ludo', LudoRoom).filterBy(['matchId']);
matchmakingService.init();

const PORT = Number(process.env.PORT) || 3003;
server.listen(PORT, () => {
  console.log(`[Ludo PvP] Server listening on port ${PORT}`);
});

export { gameServer, app };
