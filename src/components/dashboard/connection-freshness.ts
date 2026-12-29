export const CONNECTION_FRESH_MS = 20000;

// Retained packets are evidence only for their remaining timestamp lifetime.
export function receivedAt(timestamp: number, retained: boolean, now = Date.now()) {
  if (!retained) return now;
  const age = now - timestamp;
  return age >= -5000 && age < CONNECTION_FRESH_MS ? Math.min(timestamp, now) : 0;
}

export function isFresh(received: number, now = Date.now()) {
  return received > 0 && now - received < CONNECTION_FRESH_MS;
}

export function connectionReady(input: { mqttConnected: boolean; disconnectedAt: number; deviceAvailable: boolean | null; telemetryAt: number; stateAt: number; ackAt: number }, now = Date.now()) {
  const transport = input.mqttConnected || (input.disconnectedAt > 0 && now - input.disconnectedAt < 12000);
  return transport && input.deviceAvailable !== false && isFresh(Math.max(input.telemetryAt, input.stateAt, input.ackAt), now);
}
