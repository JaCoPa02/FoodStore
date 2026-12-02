const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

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

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    console.error("Order API error:", result);

    throw new Error(
      "We couldn't place your order. Please check your information and try again.",
    );
  }

  return result;
}
