import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { deliverControl } from "./control-delivery.ts";
import { MQTT_ROOT } from "./mqtt-protocol.ts";

class Broker extends EventEmitter {
  commands = [];
  subscribe(topic, options, callback) {
    this.subscribed = true;
    callback(null, [{ topic, qos: 1 }]);
  }
  publish(topic, body, options, callback) {
    assert.equal(this.subscribed, true);
    this.commands.push({ topic, command: JSON.parse(body), options });
    callback(null);
  }
  ack(id, status, retain = false) {
    this.emit("message", `${MQTT_ROOT}/ack`, Buffer.from(JSON.stringify({ id, status, timestamp: Date.now(), reason: "ESP32" })), { retain });
  }
}

test("server receives matching ESP acknowledgement independently of mobile socket", async () => {
  const broker = new Broker();
  const result = deliverControl(broker, { id: "one" }, 100);
  broker.ack("unrelated", "completed");
  broker.ack("one", "completed", true);
  broker.ack("one", "running");
  assert.equal((await result).status, "running");
  assert.equal(broker.commands.length, 1);
  assert.equal(broker.commands[0].options.retain, false);
  assert.equal(broker.listenerCount("message"), 0);
});
test("device rejection remains a rejection and is never shown as relay activation", async () => {
  const broker = new Broker();
  const result = deliverControl(broker, { id: "two" }, 100);
  broker.ack("two", "rejected");
  assert.equal((await result).status, "rejected");
});
test("lost acknowledgement does not replay a pump command", async () => {
  const broker = new Broker();
  assert.equal(await deliverControl(broker, { id: "three" }, 15), null);
  assert.equal(broker.commands.length, 1);
  assert.equal(broker.listenerCount("message"), 0);
});
test("subscription failure never publishes a command", async () => {
  const broker = new Broker();
  broker.subscribe = (_topic, _options, callback) => callback(null, [{ qos: 128 }]);
  await assert.rejects(deliverControl(broker, { id: "four" }, 100));
  assert.equal(broker.commands.length, 0);
});
test("broker disconnect is reported without command retries", async () => {
  const broker = new Broker();
  const result = deliverControl(broker, { id: "five" }, 100);
  broker.emit("close");
  await assert.rejects(result);
  assert.equal(broker.commands.length, 1);
});

test("separate read-only acknowledgement account preserves write-only command ACL", async () => {
  const writer = new Broker();
  const reader = new Broker();
  writer.subscribe = () => assert.fail("writer must never subscribe");
  reader.publish = () => assert.fail("reader must never publish");
  writer.publish = (topic, body, options, callback) => {
    assert.equal(reader.subscribed, true);
    writer.commands.push({ topic, command: JSON.parse(body), options });
    callback(null);
  };
  const result = deliverControl(writer, { id: "six" }, 100, reader);
  reader.ack("six", "completed");
  assert.equal((await result).status, "completed");
  assert.equal(writer.commands.length, 1);
  assert.equal(reader.listenerCount("message"), 0);
});
