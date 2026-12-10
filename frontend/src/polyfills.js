// Polyfill `global` for sockjs-client, which references the Node.js `global`
// object but runs in the browser via Vite.
if (typeof window !== "undefined" && typeof window.global === "undefined") {
  window.global = window;
}

if (typeof globalThis !== "undefined" && typeof globalThis.global === "undefined") {
  globalThis.global = globalThis;
}
