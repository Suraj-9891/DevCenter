const crypto = require("crypto");
const WebhookEndpoint = require("../models/WebhookEndpoint");

function signPayload(secret, bodyStr) {
  return `sha256=${crypto.createHmac("sha256", secret).update(bodyStr).digest("hex")}`;
}

async function sendSingleWebhook(endpoint, eventName, payload) {
  const bodyStr = JSON.stringify({
    event: eventName,
    timestamp: new Date().toISOString(),
    data: payload,
  });
  const sig = signPayload(endpoint.secret, bodyStr);

  try {
    const res = await fetch(endpoint.targetUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-HubCenter-Event": eventName,
        "X-HubCenter-Signature": sig,
      },
      body: bodyStr,
      signal: AbortSignal.timeout(4000),
    });
    endpoint.lastStatus = `HTTP ${res.status}`;
    endpoint.lastDeliveredAt = new Date();
    await endpoint.save().catch(() => {});
    return { ok: res.ok, status: res.status };
  } catch (err) {
    endpoint.lastStatus = `ERR: ${err.message}`;
    endpoint.lastDeliveredAt = new Date();
    await endpoint.save().catch(() => {});
    return { ok: false, error: err.message };
  }
}

function dispatchWebhooks(eventName, payload) {
  WebhookEndpoint.find({ isActive: true, events: eventName })
    .then((endpoints) => {
      for (const ep of endpoints) {
        sendSingleWebhook(ep, eventName, payload).catch(() => {});
      }
    })
    .catch(() => {});
}

module.exports = { signPayload, sendSingleWebhook, dispatchWebhooks };
