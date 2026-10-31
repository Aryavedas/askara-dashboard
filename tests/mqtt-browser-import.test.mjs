import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Paket browser MQTT.js hanya mengekspor default, berbeda dari entry Node.
const source = readFileSync(new URL('../node_modules/mqtt/dist/mqtt.esm.js', import.meta.url), 'utf8');
const context = vm.createContext({ console, URL, TextEncoder, TextDecoder, AbortController, setTimeout, clearTimeout, setInterval, clearInterval, WebSocket, ReadableStream, WritableStream, TransformStream, URLSearchParams, MessageChannel, queueMicrotask, crypto, performance, navigator: { userAgent: "Mozilla/5.0" }, fetch, Blob, Event, EventTarget, AbortSignal });
const bundle = new vm.SourceTextModule(source, { context });
await bundle.link(() => { throw new Error('Browser bundle must be self contained'); });
try { await bundle.evaluate(); } catch (error) { console.error(error.message); process.exit(1); }
assert.equal(typeof bundle.namespace.default.connect, 'function');
assert.equal(bundle.namespace.connect, undefined);
const hook = readFileSync(new URL('../src/components/dashboard/use-telemetry.ts', import.meta.url), 'utf8');
const importStatement = hook.match(/const .* = await import\("mqtt"\);/)[0];
const connectExpression = hook.match(/client = ([\w.]+)\(config\.url/)[1];
const actualImport = new vm.SourceTextModule(`${importStatement}\nexport const browserConnect = ${connectExpression};`, {
  context,
  importModuleDynamically: async () => bundle,
});
await actualImport.link(() => { throw new Error('Unexpected static import'); });
await actualImport.evaluate();
assert.equal(typeof actualImport.namespace.browserConnect, 'function');
console.log('PASS: browser MQTT export menyediakan default.connect, tanpa named connect.');
