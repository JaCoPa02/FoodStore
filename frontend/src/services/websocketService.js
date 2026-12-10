import Stomp from "stompjs";
import SockJS from "sockjs-client";

const WS_BASE_URL = import.meta.env.VITE_WS_BASE_URL || "http://localhost:8080";

let stompClient = null;
let connected = false;
let connecting = false;
let reconnectTimer = null;
let currentTrackingToken = null;

// destination -> Set of callback functions
const listeners = new Map();

// destination -> STOMP subscription object
const subscriptions = new Map();

function subscribeDestination(destination) {
  if (!connected || !stompClient) return;

  const callbacks = listeners.get(destination);

  if (!callbacks || callbacks.size === 0) return;
  if (subscriptions.has(destination)) return;

  const subscription = stompClient.subscribe(destination, (message) => {
    let payload;

    try {
      payload = JSON.parse(message.body);
    } catch (error) {
      console.error(
        `Invalid WebSocket JSON received from ${destination}:`,
        error,
      );
      return;
    }

    // Re-read the listeners because they may have changed
    // since this STOMP subscription was created.
    const currentCallbacks = listeners.get(destination);

    if (!currentCallbacks || currentCallbacks.size === 0) return;

    currentCallbacks.forEach((callback) => {
      try {
        callback(payload);
      } catch (error) {
        console.error(`WebSocket listener failed for ${destination}:`, error);
      }
    });
  });

  subscriptions.set(destination, subscription);
}

function subscribeAllDestinations() {
  listeners.forEach((callbacks, destination) => {
    if (callbacks.size > 0) {
      subscribeDestination(destination);
    }
  });
}

function scheduleReconnect() {
  if (reconnectTimer) return;

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectWebSocket({ trackingToken: currentTrackingToken });
  }, 3000);
}

export function connectWebSocket({ trackingToken } = {}) {
  if (trackingToken) {
    currentTrackingToken = trackingToken;
  }

  if (connected || connecting) return;

  connecting = true;

  const socket = new SockJS(`${WS_BASE_URL}/ws`);
  const client = Stomp.over(socket);

  stompClient = client;
  client.debug = () => {};

  const connectHeaders = {};

  if (currentTrackingToken) {
    connectHeaders.trackingToken = currentTrackingToken;
  }

  client.connect(
    connectHeaders,
    () => {
      connected = true;
      connecting = false;

      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }

      // Restore subscriptions after connecting or reconnecting.
      subscriptions.clear();
      subscribeAllDestinations();
    },
    (error) => {
      console.error("WebSocket connection error:", error);

      connected = false;
      connecting = false;
      subscriptions.clear();

      if (stompClient === client) {
        stompClient = null;
      }

      scheduleReconnect();
    },
  );

  socket.onclose = () => {
    connected = false;
    connecting = false;
    subscriptions.clear();

    if (stompClient === client) {
      stompClient = null;
    }

    scheduleReconnect();
  };
}

/**
 * Subscribe to a destination.
 * Multiple components can listen to the same destination.
 * Returns an unsubscribe function.
 */
export function subscribe(destination, callback) {
  if (!destination || typeof callback !== "function") {
    console.error("Invalid WebSocket subscription:", destination);
    return () => {};
  }

  if (!listeners.has(destination)) {
    listeners.set(destination, new Set());
  }

  const callbacks = listeners.get(destination);
  callbacks.add(callback);

  // Subscribe immediately if already connected.
  // Otherwise the callback will be subscribed after connection.
  subscribeDestination(destination);

  let isUnsubscribed = false;

  return () => {
    if (isUnsubscribed) return;

    isUnsubscribed = true;

    const currentCallbacks = listeners.get(destination);

    if (!currentCallbacks) return;

    currentCallbacks.delete(callback);

    if (currentCallbacks.size === 0) {
      listeners.delete(destination);

      const subscription = subscriptions.get(destination);

      if (subscription) {
        try {
          subscription.unsubscribe();
        } catch (error) {
          console.error(`Unable to unsubscribe from ${destination}:`, error);
        }

        subscriptions.delete(destination);
      }
    }
  };
}

export function disconnectWebSocket() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  subscriptions.forEach((subscription) => {
    try {
      subscription.unsubscribe();
    } catch (error) {
      console.error("WebSocket unsubscribe failed:", error);
    }
  });

  subscriptions.clear();
  listeners.clear();

  const client = stompClient;

  stompClient = null;
  connected = false;
  connecting = false;
  currentTrackingToken = null;

  if (client && client.connected) {
    client.disconnect(() => {});
  }
}

export function isWebSocketConnected() {
  return connected;
}
