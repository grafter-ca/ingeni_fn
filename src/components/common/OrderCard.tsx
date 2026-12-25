// src/components/common/OrderCard.tsx
import {
  Package,
  Clock,
  CheckCircle2,
  Truck,
  XCircle,
  MapPin,
  Calendar,
  CreditCard,
} from "lucide-react";
import type { Order } from "../../types/api";

interface OrderCardProps {
  order: Order;
}

const getStatusBadge = (status: string) => {
  switch (status?.toUpperCase()) {
    case "DELIVERED":
    case "COMPLETED":
      return {
        style:
          "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20",
        icon: CheckCircle2,
      };
    case "SHIPPED":
    case "IN_TRANSIT":
    case "PROCESSING":
      return {
        style:
          "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
        icon: Truck,
      };
    case "CANCELLED":
    case "FAILED":
      return {
        style:
          "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
        icon: XCircle,
      };
    case "PENDING":
    default:
      return {
        style:
          "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20",
        icon: Clock,
      };
  }
};

const getPaymentBadgeStyle = (paymentStatus?: string) => {
  switch (paymentStatus?.toUpperCase()) {
    case "SUCCESS":
    case "PAID":
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
    case "FAILED":
    case "CANCELLED":
      return "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20";
    case "PENDING":
    default:
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
  }
};

const OrderCard = ({ order }: OrderCardProps) => {
  const statusInfo = getStatusBadge(order?.status || "PENDING");
  const StatusIcon = statusInfo.icon;

  const paymentStatus = String(order?.paymentStatus || "PENDING").toUpperCase();
  const paymentBadgeStyle = getPaymentBadgeStyle(paymentStatus);

  // Safe fallback for payment method string formatting
  const formattedPaymentMethod = order?.paymentMethod
    ? order.paymentMethod.replace(/_/g, " ")
    : "Card / MoMo";

  const formattedDate = order?.createdAt
    ? new Date(order.createdAt).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : null;

  const items = Array.isArray(order?.items) ? order.items : [];
  const totalAmount = Number(order?.totalAmount ?? 0);

  return (
    <section className="group p-6 bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-white/5 rounded-3xl hover:border-blue-500/30 transition-all shadow-sm">
      {/* Top Bar: Order ID & Status Badges */}
      <section className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-gray-100 dark:border-white/5">
        <section className="flex items-center gap-3">
          <section className="p-2 bg-blue-500/10 rounded-xl text-blue-600 dark:text-blue-500">
            <Package size={20} />
          </section>
          <section>
            <span className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-gray-500 block font-medium">
              Order Reference
            </span>
            <span className="font-mono text-xs font-bold text-gray-900 dark:text-gray-200">
              #{order?.orderNumber || order?.id?.slice(-8) || "N/A"}
            </span>
          </section>
        </section>

        <section className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${paymentBadgeStyle}`}
          >
            <CreditCard size={11} />
            Payment: {paymentStatus}
          </span>

          <section
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase border ${statusInfo.style}`}
          >
            <StatusIcon size={12} />
            <span>{order?.status || "PENDING"}</span>
          </section>
        </section>
      </section>

      {/* Optional Date & Shipping Location Metadata */}
      {(formattedDate || order?.shippingAddress) && (
        <section className="flex flex-wrap items-center gap-4 text-[11px] text-gray-500 dark:text-gray-400 mb-3">
          {formattedDate && (
            <span className="inline-flex items-center gap-1.5">
              <Calendar size={12} className="text-gray-400" />
              {formattedDate}
            </span>
          )}
          {order?.shippingAddress && (
            <span className="inline-flex items-center gap-1.5 truncate max-w-full">
              <MapPin size={12} className="text-gray-400 shrink-0" />
              <span className="truncate">{order.shippingAddress}</span>
            </span>
          )}
        </section>
      )}

      {/* Items List */}
      <section className="space-y-3 my-4">
        {items.length > 0 ? (
          items.map((item: any, idx: number) => {
            // Safe property extractions across various backend payloads
            const itemName =
              item?.name ||
              item?.product?.title ||
              item?.product?.name ||
              "Product Item";
            const itemPrice = Number(item?.priceAtPurchase ?? item?.price ?? 0);
            const quantity = Number(item?.quantity ?? 1);
            const itemImage =
              item?.image ||
              item?.product?.image ||
              (Array.isArray(item?.product?.images)
                ? item.product.images[0]
                : null);

            return (
              <section
                key={item?.id || item?.productId || idx}
                className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400"
              >
                <section className="flex items-center gap-3 truncate pr-4">
                  {itemImage ? (
                    <img
                      src={itemImage}
                      alt={itemName}
                      className="w-10 h-10 rounded-xl object-cover bg-gray-100 dark:bg-white/5 shrink-0 border border-gray-200 dark:border-white/5"
                    />
                  ) : null}
                  <span className="truncate text-gray-800 dark:text-gray-300 font-medium">
                    {itemName}{" "}
                    <span className="text-gray-400 dark:text-gray-500 font-mono text-xs">
                      x{quantity}
                    </span>
                  </span>
                </section>
                <span className="font-mono text-xs text-gray-700 dark:text-gray-400 shrink-0 font-semibold">
                  RF {(itemPrice * quantity).toLocaleString()}
                </span>
              </section>
            );
          })
        ) : (
          <p className="text-xs text-gray-400 dark:text-gray-500 italic">
            No item details available
          </p>
        )}
      </section>

      {/* Footer: Payment Method & Total */}
      <section className="mt-4 pt-4 border-t border-gray-100 dark:border-white/5 flex items-center justify-between">
        <span className="text-xs text-gray-500 capitalize">
          Paid via{" "}
          <span className="text-gray-700 dark:text-gray-400 font-medium">
            {formattedPaymentMethod}
          </span>
        </span>
        <section className="text-right">
          <span className="text-[10px] uppercase text-gray-400 dark:text-gray-500 block font-medium">
            Total
          </span>
          <span className="text-gray-900 dark:text-white font-black text-lg font-mono">
            RF {totalAmount.toLocaleString()}
          </span>
        </section>
      </section>
    </section>
  );
};

export default OrderCard;