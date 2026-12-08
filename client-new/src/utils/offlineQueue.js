const QUEUE_KEY = "hubcenter_offline_action_queue_v1";
const QUEUE_EVENT = "hubcenter:offline-queue";

function emitQueueChange(queue) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(QUEUE_EVENT, { detail: queue }));
  }
}

export function getOfflineQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOfflineQueue(queue) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  emitQueueChange(queue);
}

export function enqueueOfflineAction({ type, url, method = "POST", payload, orderId }) {
  const queue = getOfflineQueue();
  const idempotencyKey = `${type}:${orderId}`;
  const filtered = queue.filter((item) => item.idempotencyKey !== idempotencyKey);
  const next = [
    ...filtered,
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      idempotencyKey,
      type,
      url,
      method,
      payload,
      orderId,
      queuedAt: new Date().toISOString(),
    },
  ];
  saveOfflineQueue(next);
  return next;
}

export function clearOfflineQueue() {
  saveOfflineQueue([]);
}

export function removeOfflineAction(id) {
  const next = getOfflineQueue().filter((item) => item.id !== id);
  saveOfflineQueue(next);
  return next;
}

export function subscribeOfflineQueue(listener) {
  if (typeof window === "undefined") return () => {};
  const handler = (e) => listener(e.detail || getOfflineQueue());
  window.addEventListener(QUEUE_EVENT, handler);
  return () => window.removeEventListener(QUEUE_EVENT, handler);
}

export async function flushOfflineQueue(apiClient) {
  const queue = getOfflineQueue();
  if (queue.length === 0) return { synced: 0, remaining: 0, errors: [] };

  const remaining = [];
  const errors = [];
  let synced = 0;

  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    try {
      await apiClient.request({
        url: item.url,
        method: item.method || "POST",
        data: item.payload,
      });
      synced++;
    } catch (err) {
      // Drop permanently rejected 4xx validation errors so they do not block later actions
      const status = err?.response?.status;
      if (status && status >= 400 && status < 500) {
        errors.push({
          orderId: item.orderId,
          message: err.response?.data?.message || "Rejected by server",
        });
      } else {
        // Network still unreachable: keep this and subsequent items in FIFO order
        remaining.push(...queue.slice(i));
        break;
      }
    }
  }

  saveOfflineQueue(remaining);
  return { synced, remaining: remaining.length, errors };
}
