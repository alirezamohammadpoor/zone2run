"use client";

import { useState } from "react";
import LocaleLink from "@/components/LocaleLink";
import dynamic from "next/dynamic";
import { useModalScrollRestoration } from "@/hooks/useModalScrollRestoration";

// Lazy load FocusLock - only needed when modal is visible
const FocusLock = dynamic(() => import("react-focus-lock"), { ssr: false });
import { useEscapeKey } from "@/hooks/useEscapeKey";
import { useInertBackground } from "@/hooks/useInertBackground";
import { useHasMounted } from "@/hooks/useHasMounted";
import Image from "next/image";
import { useCartStore, CART_STORAGE_KEY } from "@/lib/cart/store";
import { formatCurrency } from "@/lib/utils/formatPrice";
import { createCart, verifyCart } from "@/lib/shopify/cart";
import { useLocale } from "@/lib/locale/LocaleContext";
import { checkCartAvailability } from "@/lib/actions/cart";
import { Backdrop } from "@/components/ui/Backdrop";
import { ModalHeader } from "@/components/ui/ModalHeader";

function CartModal({
  isCartOpen,
  setIsCartOpen,
}: {
  isCartOpen: boolean;
  setIsCartOpen: (isOpen: boolean) => void;
}) {
  // Granular selectors - only re-render when specific values change
  const items = useCartStore((state) => state.items);
  const removeItem = useCartStore((state) => state.removeItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeAllItems = useCartStore((state) => state.removeAllItems);
  // Compute total inline - avoids function call overhead
  const totalPrice = useCartStore((state) =>
    state.items.reduce((sum, i) => sum + (i.price?.amount || 0) * i.quantity, 0)
  );
  const { unlockScroll } = useModalScrollRestoration();
  const hasMounted = useHasMounted();
  const { country } = useLocale();

  const handleClose = () => {
    setIsCartOpen(false);
    setTimeout(() => {
      unlockScroll();
    }, 300);
  };

  useEscapeKey(isCartOpen, handleClose);
  useInertBackground(isCartOpen);

  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);
  const [oosItems, setOosItems] = useState<string[]>([]);

  // Non-blocking quantity updates - UI updates immediately, API syncs in background
  const handleIncreaseQuantity = (itemId: string, currentQuantity: number) => {
    updateQuantity(itemId, currentQuantity + 1);
  };

  const handleDecreaseQuantity = (itemId: string, currentQuantity: number) => {
    if (currentQuantity > 1) {
      updateQuantity(itemId, currentQuantity - 1);
    }
  };

  return (
    <>
      <Backdrop isOpen={isCartOpen} onClick={handleClose} />
      <FocusLock disabled={!isCartOpen}>
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-title"
          inert={!isCartOpen ? true : undefined}
          className={
            "fixed inset-0 bg-white z-50 transform transition-transform duration-300 ease-drawer motion-reduce:transition-none flex flex-col xl:left-auto xl:right-0 xl:w-1/2 overscroll-contain" +
            (isCartOpen ? " translate-x-0" : " translate-x-full")
          }
        >
          <ModalHeader
            title="Cart"
            titleId="cart-title"
            onClose={handleClose}
            bordered
          />

          {/* Scrollable Content Area */}
          <div className="flex-1 min-h-0 overflow-y-auto px-2 overscroll-contain">
            {hasMounted ? (
              items.length > 0 ? (
                <div className="py-4">
                  {items.map((item) => {
                    const isOos = oosItems.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className={`flex w-full overflow-hidden pb-8 ${isOos ? "opacity-50" : ""}`}
                      >
                        <LocaleLink
                          href={`/products/${item.productHandle}`}
                          onClick={handleClose}
                          className="flex-shrink-0"
                        >
                          {item.image && (
                            <Image
                              src={item.image}
                              alt={item.title}
                              width={80}
                              height={120}
                              className="h-[120px] w-[80px] object-cover"
                            />
                          )}
                        </LocaleLink>
                        <div className="ml-4 flex flex-1 gap-1 flex-col overflow-hidden text-xs">
                          <LocaleLink
                            href={`/products/${item.productHandle}`}
                            onClick={handleClose}
                            className="hover:underline"
                          >
                            {item.brand && (
                              <p className="font-medium">{item.brand}</p>
                            )}
                            <p>{item.title}</p>
                          </LocaleLink>
                          <p>Size: {item.size}</p>
                          <p>
                            {formatCurrency(item.price?.amount, item.price?.currencyCode)}
                          </p>
                          {isOos && (
                            <p className="text-red-500">Out of Stock</p>
                          )}
                          <div className="-ml-4 w-full flex items-center">
                            <button
                              className="cursor-pointer hover:text-gray-500 min-h-[44px] min-w-[44px]"
                              onClick={() =>
                                handleDecreaseQuantity(item.id, item.quantity)
                              }
                              aria-label={`Decrease quantity for ${item.title}`}
                            >
                              −
                            </button>
                            <span>{item.quantity}</span>
                            <button
                              className="cursor-pointer hover:text-gray-500 min-h-[44px] min-w-[44px]"
                              onClick={() =>
                                handleIncreaseQuantity(item.id, item.quantity)
                              }
                              aria-label={`Increase quantity for ${item.title}`}
                            >
                              +
                            </button>
                            <button
                              className="ml-auto -mr-4 cursor-pointer hover:text-gray-500 min-h-[44px] min-w-[44px]"
                              onClick={() => removeItem(item.id)}
                              aria-label={`Remove ${item.title} from cart`}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <button
                    className="text-xs cursor-pointer hover:text-gray-500 w-full text-center mb-4"
                    onClick={() => {
                      removeAllItems();
                    }}
                  >
                    Remove All Items
                  </button>
                </div>
              ) : (
                <div className="flex w-full overflow-hidden justify-center items-center h-full flex-col">
                  <p className="text-xs">Your cart is currently empty</p>
                  <LocaleLink
                    href="/"
                    className="text-xs font-bold mt-4"
                    onClick={handleClose}
                  >
                    Explore our products
                  </LocaleLink>
                </div>
              )
            ) : null}
          </div>

          {/* Fixed Bottom Section */}
          <div
            className="flex-shrink-0 border-t border-gray-300 bg-white"
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          >
            <div className="px-2 py-4 h-full flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs">
                <div className="flex flex-col gap-2">
                  <p>Subtotal</p>
                  <p className="text-gray-500">Tax</p>
                  <p className="text-gray-500">Shipping</p>
                  <p className="font-semibold">Total</p>
                </div>
                <div className="flex flex-col gap-2 items-end">
                  <p>
                    {hasMounted && totalPrice
                      ? formatCurrency(totalPrice, items[0]?.price?.currencyCode)
                      : ""}
                  </p>
                  <p className="text-gray-500">Calculated at checkout</p>
                  <p className="text-gray-500">Calculated at checkout</p>
                  <p className="font-semibold">
                    {hasMounted && totalPrice
                      ? formatCurrency(totalPrice, items[0]?.price?.currencyCode)
                      : ""}
                  </p>
                </div>
              </div>

              {oosItems.length > 0 && (
                <p className="text-xs text-red-500 mb-2">
                  Some items are no longer available. Remove them to continue.
                </p>
              )}

              <button
                className="mt-4 bg-black text-white text-xs py-3 w-full cursor-pointer hover:bg-gray-800 disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed"
                onClick={async () => {
                  if (items.length === 0) return;

                  setIsCheckingAvailability(true);
                  setOosItems([]);

                  try {
                    // Check availability - single Shopify request
                    const variantIds = items.map((i) => i.variantId);
                    const availability =
                      await checkCartAvailability(variantIds);

                    // Find unavailable items (by cart item id)
                    const unavailable = items
                      .filter((item) => availability[item.variantId] === false)
                      .map((item) => item.id);

                    if (unavailable.length > 0) {
                      setOosItems(unavailable);
                      setIsCheckingAvailability(false);
                      return;
                    }

                    // All available - proceed to checkout
                    setIsCheckingAvailability(false);
                    setIsRedirecting(true);

                    // Verify existing cart is still valid (Shopify carts expire after 30 days)
                    const state = useCartStore.getState();
                    if (state.shopifyCartId) {
                      const freshCheckoutUrl = await verifyCart(
                        state.shopifyCartId,
                      );
                      if (freshCheckoutUrl) {
                        window.location.href = freshCheckoutUrl;
                        return;
                      }
                      // Cart expired — clear stale data, fall through to create fresh cart
                      state.setShopifyCart("", "", {});
                    }

                    // Fallback: create cart with ALL items in single API call
                    const cartResult = await createCart(
                      items.map((i) => ({
                        variantId: i.variantId,
                        quantity: i.quantity,
                      })),
                      country,
                    );

                    if (cartResult) {
                      state.setShopifyCart(
                        cartResult.cartId,
                        cartResult.checkoutUrl,
                        cartResult.lineIds,
                      );

                      // Sync write — Zustand persist is async and won't flush before redirect
                      const stored = JSON.parse(
                        localStorage.getItem(CART_STORAGE_KEY) || "{}"
                      );
                      stored.state = {
                        ...stored.state,
                        shopifyCartId: cartResult.cartId,
                        shopifyCheckoutUrl: cartResult.checkoutUrl,
                        shopifyLineIds: cartResult.lineIds,
                      };
                      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(stored));

                      window.location.href = cartResult.checkoutUrl;
                    } else {
                      // Cart creation failed without throwing
                      setIsRedirecting(false);
                    }
                  } catch (error) {
                    console.error("Checkout failed:", error);
                    setIsCheckingAvailability(false);
                    setIsRedirecting(false);
                  }
                }}
                disabled={
                  items.length === 0 || isCheckingAvailability || isRedirecting
                }
              >
                {isCheckingAvailability
                  ? "Processing..."
                  : isRedirecting
                    ? "Redirecting..."
                    : "Go to checkout"}
              </button>
            </div>
          </div>
        </div>
      </FocusLock>
    </>
  );
}

export default CartModal;
