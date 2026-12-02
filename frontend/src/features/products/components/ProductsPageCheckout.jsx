import CheckoutDialog from "../../../components/CheckoutDialog";

export default function ProductsPageCheckout({
  open,
  onClose,
  cart,
  subtotal,
  increaseQuantity,
  decreaseQuantity,
  removeFromCart,
  onPlaceOrder,
}) {
  const handleUpdateQuantity = async (item, quantity) => {
    const currentQuantity = Number(item.quantity || 0);

    try {
      if (quantity > currentQuantity) {
        await increaseQuantity(item);
      } else if (quantity < currentQuantity) {
        await decreaseQuantity(item);
      }
    } catch (err) {
      console.error("Failed to update checkout quantity:", err);
    }
  };

  const handleRemoveItem = async (item) => {
    try {
      await removeFromCart(item);
    } catch (err) {
      console.error("Failed to remove checkout item:", err);
    }
  };

  return (
    <CheckoutDialog
      open={open}
      onClose={onClose}
      cart={cart}
      subtotal={subtotal}
      onUpdateQuantity={handleUpdateQuantity}
      onRemoveItem={handleRemoveItem}
      onPlaceOrder={onPlaceOrder}
    />
  );
}
