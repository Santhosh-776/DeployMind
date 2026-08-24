import { Response } from 'express';

interface SSEClient {
  id: string;
  res: Response;
}

const clients = new Map<string, Response>();

/**
 * Register a new SSE client connection
 */
export function addClient(clientId: string, res: Response) {
  clients.set(clientId, res);
  console.log(`[SSE] Client connected: ${clientId} (Total active clients: ${clients.size})`);

  // Send initial handshake
  res.write(`event: connected\ndata: ${JSON.stringify({ clientId, timestamp: new Date().toISOString() })}\n\n`);
}

/**
 * Remove an SSE client connection
 */
export function removeClient(clientId: string) {
  clients.delete(clientId);
  console.log(`[SSE] Client disconnected: ${clientId} (Total active clients: ${clients.size})`);
}

/**
 * Broadcast an SSE event to all connected clients
 */
export function broadcastEvent(eventType: string, data: any) {
  const payload = `event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`;

  for (const [clientId, res] of clients.entries()) {
    try {
      res.write(payload);
    } catch (err: any) {
      console.warn(`[SSE] Failed writing to client ${clientId}:`, err.message);
      clients.delete(clientId);
    }
  }
}

// Keep-alive heartbeat every 20 seconds to prevent proxy timeouts
setInterval(() => {
  if (clients.size > 0) {
    for (const [clientId, res] of clients.entries()) {
      try {
        res.write(`: keep-alive ${Date.now()}\n\n`);
      } catch {
        clients.delete(clientId);
      }
    }
  }
}, 20_000);
