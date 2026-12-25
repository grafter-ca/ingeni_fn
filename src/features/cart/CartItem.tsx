// src/components/cart/CartItem.tsx
import { ArrowLeft, Minus, Plus, Trash2, Store } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useCartActions } from "../../hooks/useCartActions";
import { useCartStore } from "../../store/cartStore";

function CartItem() {
  const navigate = useNavigate();
  const { items } = useCartStore();
  const { handleRemoveFromCart, handleUpdateQuantity } = useCartActions();
  if (items.length === 0) return null;

  return (
    <section className="lg:col-span-2 flex flex-col gap-4">
      {items.map((item) => (
        <section
          key={item.id}
          className="flex gap-4 bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-white/5 p-4 rounded-2xl group transition-colors shadow-sm"
        >
          {/* Image */}
          <Link to={`/products/${item.id}`} className="shrink-0">
            <section className="w-24 h-24 bg-gray-100 dark:bg-gray-900 rounded-xl overflow-hidden border border-gray-200 dark:border-white/10">
              <img
                src={item.image ?? "/placeholder.png"}
                alt={item.name || "Product"}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/placeholder.png";
                }}
              />
            </section>
          </Link>

          {/* Info */}
          <section className="flex-1 flex flex-col justify-between">
            <section className="flex items-start justify-between gap-2">
              <section className="flex flex-col">
                <Link
                  to={`/products/${item.id}`}
                  className="font-bold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors line-clamp-1 text-sm"
                >
                  {item.name}
                </Link>

                {/* PRODUCTION SAFE: Optional chaining for vendorId */}
                <section className="flex items-center gap-1 text-[10px] text-gray-500 mt-1 uppercase tracking-wider">
                  <Store size={10} />
                  <span>
                    Vendor: {item.vendorId ? `${item.vendorId.slice(0, 8)}...` : "Unknown"}
                  </span>
                </section>
              </section>
              <button
                onClick={() => handleRemoveFromCart(item.id)}
                className="text-gray-400 dark:text-gray-600 hover:text-red-600 dark:hover:text-red-500 transition-colors p-2"
                aria-label="Remove item"
              >
                <Trash2 size={16} />
              </button>
            </section>

            <section className="flex items-center justify-between mt-3">
              {/* Quantity Controls */}
              <section className="flex items-center bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg p-1">
                <button
                  onClick={() => handleUpdateQuantity(item.id, Math.max(1, item.quantity - 1))}
                  className="w-7 h-7 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-white/10 rounded-md transition-colors text-gray-700 dark:text-white"
                  disabled={item.quantity <= 1}
                >
                  <Minus size={12} />
                </button>
                <span className="w-8 text-center text-xs font-bold text-gray-900 dark:text-white">
                  {item.quantity}
                </span>
                <button
                  onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                  className="w-7 h-7 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-white/10 rounded-md transition-colors text-gray-700 dark:text-white"
                >
                  <Plus size={12} />
                </button>
              </section>

              {/* Price Display */}
              <section className="text-right">
                <p className="font-black text-gray-900 dark:text-white text-sm">
                  RF {(Number(item.price || 0) * item.quantity).toLocaleString()}
                </p>
              </section>
            </section>
          </section>
        </section>
      ))}

      <button
        onClick={() => navigate("/products")}
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors mt-4 w-fit font-medium"
      >
        <ArrowLeft size={16} /> Continue Shopping
      </button>
    </section>
  );
}

export default CartItem;