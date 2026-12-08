// Lightweight in-memory Server-Sent Events (SSE) broadcaster (zero external dependencies)
const clients = new Set();

function subscribeEvents(req, res) {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`);

  const client = { res };
  clients.add(client);

  const heartbeat = setInterval(() => {
    try {
      res.write(": ping\n\n");
    } catch {
      clearInterval(heartbeat);
      clients.delete(client);
    }
  }, 25000);

  req.on("close", () => {
    clearInterval(heartbeat);
    clients.delete(client);
  });
}

function broadcastEvent(type, payload = {}) {
  if (clients.size === 0) return;
  const serialized = JSON.stringify({ type, payload, ts: Date.now() });
  const frame = `event: hubcenter\ndata: ${serialized}\n\n`;

  for (const client of clients) {
    try {
      client.res.write(frame);
    } catch {
      clients.delete(client);
    }
  }
}

module.exports = {
  subscribeEvents,
  broadcastEvent,
};
