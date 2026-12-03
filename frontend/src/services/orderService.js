const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

const GUEST_ID_KEY = "foodstore_guest_id";

function getGuestId() {
  let guestId = localStorage.getItem(GUEST_ID_KEY);

  if (!guestId) {
    guestId = crypto.randomUUID();
    localStorage.setItem(GUEST_ID_KEY, guestId);
  }

  return guestId;
}

async function handleApiResponse(response, fallbackMessage) {
  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.message || result?.detail || result?.error || fallbackMessage,
    );
  }

  return result;
}

// Place a new order.
export async function placeOrder(orderDetails, cart) {
  const orderItems = cart.map((item) => {
    const productId = item.productId ?? item.product?.id ?? item.id;
    const quantity = Number(item.quantity);

    if (!productId || !Number.isInteger(quantity) || quantity < 1) {
      throw new Error(
        `Invalid cart item: ${
          item.productName ?? item.name ?? "Unknown product"
        }`,
      );
    }

    return {
      productId: Number(productId),
      quantity,
    };
  });

  const requestBody = {
    guestId: getGuestId(),
    customerName: orderDetails.customerName,
    contactNumber: orderDetails.contactNumber,
    orderType: orderDetails.orderType,
    tableNumber:
      orderDetails.orderType === "DINE_IN" ? orderDetails.tableNumber : null,
    paymentMethod: orderDetails.paymentMethod,
    items: orderItems,
  };

  const response = await fetch(`${API_BASE_URL}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  });

  const result = await handleApiResponse(
    response,
    "We couldn't place your order. Please check your information and try again.",
  );

  return result;
}

// Retrieve all orders belonging to the current guest.
export async function getGuestOrders() {
  const guestId = getGuestId();

  const response = await fetch(
    `${API_BASE_URL}/orders/guest/${encodeURIComponent(guestId)}`,
  );

  return handleApiResponse(
    response,
    "We couldn't retrieve your orders. Please try again.",
  );
}

// Retrieve one order using its order code.
export async function trackOrder(orderCode) {
  if (!orderCode || !orderCode.trim()) {
    throw new Error("Please enter your order code.");
  }

  const response = await fetch(
    `${API_BASE_URL}/orders/${encodeURIComponent(orderCode.trim())}`,
  );

  return handleApiResponse(
    response,
    "We couldn't find your order. Please check the order code.",
  );
}
