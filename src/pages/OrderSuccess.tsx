// src/pages/OrderSuccess.tsx
import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  CheckCircle,
  Package,
  ArrowRight,
  Printer,
  Clock,
  CreditCard,
  AlertCircle,
  Headset,
  Phone,
  MessageCircle,
  ShieldCheck,
  Copy,
  Check,
  UploadCloud,
} from "lucide-react";
import { useOrderStore } from "../store/useOrderStore";
import type { Order } from "../types/api";
import { PaymentProofUpload } from "../components/common/PaymentProofUpload";
import { socket } from "../libs/socket";

const matchesOrderIdentifier = (
  order: Order | null | undefined,
  rawParam?: string,
) => {
  if (!order || !rawParam) return false;
  const target = rawParam.trim().toUpperCase();
  const orderNum = String(order.orderNumber || "").toUpperCase();
  const orderId = String(order.id || "").toUpperCase();

  return (
    orderNum === target ||
    orderId === target ||
    orderId.endsWith(target) ||
    orderId.slice(-8) === target
  );
};

const OrderSuccess = () => {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const {
    currentOrder: storeCurrentOrder,
    orders,
    filteredOrders,
    initSocket,
    fetchAllOrders,
    fetchMyOrders,
    fetchOrderById,
    clearOrder,
  } = useOrderStore();

  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);
  const [copied, setCopied] = useState(false);
  const hasRequestedListRef = useRef(false);
  const hasRequestedByIdRef = useRef<string | null>(null);

  const supportTeam = {
    phone: "+250786015225",
    email: "team@ingenistore.com",
    whatsapp: "+250786015225",
  };

  useEffect(() => {
    initSocket();
    return () => {
      clearOrder();
    };
  }, [initSocket, clearOrder]);

  useEffect(() => {
    if (
      !hasRequestedListRef.current &&
      orders.length === 0 &&
      filteredOrders.length === 0
    ) {
      hasRequestedListRef.current = true;
      void fetchAllOrders().catch(() => {
        if (typeof fetchMyOrders === "function") {
          void fetchMyOrders();
        }
      });
    }
  }, [orders.length, filteredOrders.length, fetchAllOrders, fetchMyOrders]);

  useEffect(() => {
    if (!orderNumber) return;

    const candidateList = [
      storeCurrentOrder,
      ...(Array.isArray(orders) ? orders : []),
      ...(Array.isArray(filteredOrders) ? filteredOrders : []),
    ];

    const matched = candidateList.find((o) =>
      matchesOrderIdentifier(o, orderNumber),
    );

    if (matched) {
      setCurrentOrder(matched);
      return;
    }

    if (hasRequestedByIdRef.current !== orderNumber) {
      hasRequestedByIdRef.current = orderNumber;
      void fetchOrderById(orderNumber)
        .then((fetched) => {
          if (fetched) {
            setCurrentOrder(fetched);
          }
        })
        .catch(() => {
          // Falls back gracefully to route orderNumber display
        });
    }
  }, [
    orderNumber,
    storeCurrentOrder,
    orders,
    filteredOrders,
    fetchOrderById,
  ]);

  useEffect(() => {
    const handleLiveOrderSync = (payload: any) => {
      if (payload && typeof payload === "object" && payload.id) {
        if (
          matchesOrderIdentifier(payload as Order, orderNumber) ||
          String(payload.id) === String(currentOrder?.id)
        ) {
          setCurrentOrder((prev) => (prev ? { ...prev, ...payload } : payload));
        }
      }

      if (currentOrder?.id) {
        void fetchOrderById(currentOrder.id).catch(() => {});
      } else if (orderNumber) {
        void fetchOrderById(orderNumber).catch(() => {});
      }
    };

    socket?.on?.("orderUpdated", handleLiveOrderSync);
    socket?.on?.("order:updated", handleLiveOrderSync);
    socket?.on?.("payment:updated", handleLiveOrderSync);

    return () => {
      socket?.off?.("orderUpdated", handleLiveOrderSync);
      socket?.off?.("order:updated", handleLiveOrderSync);
      socket?.off?.("payment:updated", handleLiveOrderSync);
    };
  }, [currentOrder?.id, fetchOrderById, orderNumber]);

  const paymentStatus = String(
    currentOrder?.paymentStatus || "PENDING",
  ).toUpperCase();
  const isPaid = paymentStatus === "SUCCESS" || paymentStatus === "PAID";

  const handleCopyOrderNumber = async () => {
    const valueToCopy = currentOrder?.orderNumber || orderNumber;
    if (!valueToCopy) return;
    try {
      await navigator.clipboard.writeText(valueToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.error("Failed to copy order number:", err);
    }
  };

  const orderItems = Array.isArray((currentOrder as any)?.items)
    ? (currentOrder as any).items
    : [];

  return (
    <section className="min-h-screen bg-gray-50 dark:bg-[#050505] text-gray-900 dark:text-white flex items-center justify-center px-4 sm:px-6 py-12 font-poppins transition-colors duration-200">
      {/* Printable Receipt Styles */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-receipt, #printable-receipt * {
            visibility: visible;
          }
          #printable-receipt {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 20px;
            background: white !important;
            color: black !important;
            border: none !important;
            box-shadow: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <section
        id="printable-receipt"
        className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left/Main Column: Status, Verification, and Next Steps */}
        <section className="lg:col-span-7 bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-xl transition-all flex flex-col justify-between">
          <section>
            {/* Top Header Card / Status Section */}
            <section className="text-center pb-6 border-b border-gray-100 dark:border-white/5">
              <section className="mb-4 flex justify-center">
                <section
                  className={`p-4 rounded-full border ${
                    isPaid
                      ? "bg-green-500/10 border-green-500/20 text-green-500"
                      : "bg-amber-500/10 border-amber-500/20 text-amber-500"
                  }`}
                >
                  {isPaid ? (
                    <CheckCircle size={48} className="animate-pulse" />
                  ) : (
                    <CreditCard size={48} className="animate-bounce" />
                  )}
                </section>
              </section>

              <section className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 text-xs font-semibold uppercase tracking-wider mb-2">
                <ShieldCheck size={14} /> Official IngeniStore Transaction
              </section>

              <h1 className="text-2xl font-black uppercase tracking-wide mb-1">
                {isPaid ? "Order Confirmed!" : "Payment Pending Review"}
              </h1>

              <section className="mt-2 flex flex-col items-center justify-center gap-1.5">
                <p className="text-gray-500 dark:text-gray-400 text-xs sm:text-sm">
                  Order Number: {currentOrder?.orderNumber || orderNumber}
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopyOrderNumber()}
                  title="Click to copy order Number"
                  className="group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-500/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-all cursor-pointer shadow-2xs"
                >
                  <span className="text-blue-600 dark:text-blue-400 font-mono font-bold tracking-wide text-sm sm:text-base">
                    #{currentOrder?.orderNumber || orderNumber}
                  </span>
                  {copied ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                      <Check size={12} /> Copied!
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-blue-500 group-hover:text-blue-700 dark:group-hover:text-blue-300">
                      <Copy size={12} /> Copy
                    </span>
                  )}
                </button>
              </section>
            </section>

            {/* Payment Verification Banner */}
            <section
              className={`my-5 p-4 rounded-2xl border text-xs flex items-start gap-3 text-left shadow-2xs ${
                isPaid
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-800 dark:text-emerald-300"
                  : "bg-amber-500/10 border-amber-500/20 text-amber-800 dark:text-amber-300"
              }`}
            >
              {isPaid ? (
                <CheckCircle
                  size={18}
                  className="shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5"
                />
              ) : (
                <AlertCircle
                  size={18}
                  className="shrink-0 text-amber-600 dark:text-amber-400 mt-0.5"
                />
              )}
              <section className="space-y-0.5">
                <strong className="block uppercase tracking-wider font-bold">
                  Payment State: {paymentStatus}
                </strong>
                <p className="text-gray-600 dark:text-gray-300 text-xs">
                  {isPaid
                    ? "Funds verified. Fulfillment center is preparing your items."
                    : "Please upload your payment proof below or contact support to complete verification."}
                </p>
              </section>
            </section>

            {/* Order Summary Breakdown when matched */}
            {currentOrder && (
              <section className="mb-5 bg-gray-50 dark:bg-white/2 border border-gray-100 dark:border-white/5 rounded-2xl p-4 text-left space-y-2.5 text-xs">
                <section className="flex items-center justify-between text-[11px] uppercase tracking-wider text-gray-400 font-bold">
                  <span>Order Summary</span>
                  <span>{currentOrder.paymentMethod || "MOBILE_MONEY"}</span>
                </section>

                {orderItems.length > 0 && (
                  <section className="space-y-1.5 border-y border-gray-200/70 dark:border-white/5 py-2.5">
                    {orderItems.map((item: any, idx: number) => {
                      const title =
                        item?.product?.title ||
                        item?.product?.name ||
                        item?.name ||
                        `Item ${idx + 1}`;
                      const qty = Number(item?.quantity || 1);
                      const unitPrice = Number(
                        item?.priceAtPurchase ?? item?.product?.price ?? 0,
                      );
                      return (
                        <section
                          key={item?.id || `${title}-${idx}`}
                          className="flex items-center justify-between gap-2 text-gray-700 dark:text-gray-300"
                        >
                          <span className="truncate">
                            {title} × {qty}
                          </span>
                          <span className="font-mono font-semibold shrink-0">
                            RF {(unitPrice * qty).toLocaleString()}
                          </span>
                        </section>
                      );
                    })}
                  </section>
                )}

                <section className="flex items-center justify-between font-bold text-sm text-gray-900 dark:text-white pt-0.5">
                  <span>Total Amount</span>
                  <span className="font-mono text-blue-600 dark:text-blue-400">
                    RF{" "}
                    {Number(
                      (currentOrder as any).totalAmount || 0,
                    ).toLocaleString()}
                  </span>
                </section>
              </section>
            )}

            {/* Conditional Payment Proof Upload Component */}
            {!isPaid && currentOrder && (
              <section className="no-print my-6">
                <section className="p-4 bg-gray-50 dark:bg-white/2 border border-gray-100 dark:border-white/5 rounded-2xl">
                  <section className="flex items-center gap-2 mb-3 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    <UploadCloud size={16} /> Submit Proof of Payment
                  </section>
                  <PaymentProofUpload
                    orderId={currentOrder.id}
                    orderNumber={currentOrder.orderNumber}
                    onSuccess={() => {
                      void fetchOrderById(currentOrder.id);
                    }}
                  />
                </section>
              </section>
            )}

            {/* Status Timeline / Next Steps */}
            <section className="bg-gray-50 dark:bg-white/2 border border-gray-100 dark:border-white/5 rounded-2xl p-5 text-left">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3">
                Fulfillment Workflow &amp; Next Steps
              </h3>
              <ul className="space-y-3">
                <li className="flex gap-3 items-start">
                  <section className="p-1.5 rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                    <Package size={15} />
                  </section>
                  <span className="text-xs text-gray-700 dark:text-gray-300">
                    {isPaid
                      ? "Items queued for secure packaging and courier handover."
                      : "Products reserved. Automatic fulfillment unlocks upon admin verification."}
                  </span>
                </li>
                <li className="flex gap-3 items-start">
                  <section className="p-1.5 rounded-lg bg-gray-200 dark:bg-white/10 text-gray-500 dark:text-gray-400 shrink-0 mt-0.5">
                    <Clock size={15} />
                  </section>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    Tracking links and SMS updates will dispatch once transit
                    begins.
                  </span>
                </li>
              </ul>
            </section>
          </section>

          {/* Action Buttons inside Left Card (Hidden on Print) */}
          <section className="no-print mt-6 pt-6 border-t border-gray-100 dark:border-white/5 space-y-3">
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link
                to="/my-orders"
                className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-xl font-bold uppercase transition-all text-xs tracking-wider shadow-lg shadow-blue-600/20 cursor-pointer"
              >
                Track History
              </Link>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center justify-center gap-2 bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 py-3 rounded-xl font-bold uppercase transition-all text-xs tracking-wider cursor-pointer text-gray-900 dark:text-white hover:bg-gray-200 dark:hover:bg-white/10"
              >
                <Printer size={15} /> Print Receipt
              </button>
            </section>

            <section className="text-center pt-1">
              <Link
                to="/products"
                className="inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-900 dark:hover:text-white transition-all text-xs uppercase font-bold tracking-wider"
              >
                Continue Shopping <ArrowRight size={13} />
              </Link>
            </section>
          </section>
        </section>

        {/* Right Column: Support & Help Section */}
        <section className="lg:col-span-5 bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-xl transition-all flex flex-col justify-between space-y-6">
          <section className="space-y-4">
            <section className="flex items-center gap-3 pb-4 border-b border-gray-100 dark:border-white/5">
              <section className="p-3 rounded-2xl bg-blue-600/10 text-blue-600 dark:text-blue-500 shrink-0">
                <Headset size={22} />
              </section>
              <section>
                <h3 className="font-bold text-gray-900 dark:text-white text-sm">
                  Need Assistance?
                </h3>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  Handling payment verifications &amp; fulfillment queries 24/7.
                </p>
              </section>
            </section>

            <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
              If your payment proof upload fails or order status hasn&apos;t
              updated within a reasonable window, reach out immediately with your
              reference code{" "}
              <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                #{currentOrder?.orderNumber || orderNumber}
              </span>
              .
            </p>
          </section>

          <section className="no-print space-y-2.5">
            <a
              href={`tel:${supportTeam.phone}`}
              className="p-3 rounded-2xl bg-gray-50 dark:bg-white/5 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 transition flex items-center gap-3 border border-gray-200 dark:border-white/10 group text-xs font-medium shadow-2xs"
            >
              <Phone
                size={16}
                className="text-blue-600 dark:text-blue-400 group-hover:text-white transition shrink-0"
              />
              <section className="overflow-hidden">
                <p className="text-gray-400 text-[9px] uppercase font-bold group-hover:text-white/80">
                  Call Support
                </p>
                <p className="font-semibold text-gray-800 dark:text-gray-200 group-hover:text-white truncate">
                  {supportTeam.phone}
                </p>
              </section>
            </a>

            <a
              href={`mailto:${supportTeam.email}?subject=Delayed Order Inquiry - #${currentOrder?.orderNumber || orderNumber}`}
              className="p-3 rounded-2xl bg-gray-50 dark:bg-white/5 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 transition flex items-center gap-3 border border-gray-200 dark:border-white/10 group text-xs font-medium shadow-2xs"
            >
              <MessageCircle
                size={16}
                className="text-blue-600 dark:text-blue-400 group-hover:text-white transition shrink-0"
              />
              <section className="overflow-hidden">
                <p className="text-gray-400 text-[9px] uppercase font-bold group-hover:text-white/80">
                  Email Desk
                </p>
                <p className="font-semibold text-gray-800 dark:text-gray-200 group-hover:text-white truncate">
                  {supportTeam.email}
                </p>
              </section>
            </a>

            <a
              href={`https://wa.me/${supportTeam.whatsapp.replace("+", "")}?text=Hello%20IngeniStore%20Support,%20I%20am%20inquiring%20about%20my%20order%20%23${currentOrder?.orderNumber || orderNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 rounded-2xl bg-gray-50 dark:bg-white/5 hover:bg-emerald-600 hover:text-white dark:hover:bg-emerald-600 transition flex items-center gap-3 border border-gray-200 dark:border-white/10 group text-xs font-medium shadow-2xs"
            >
              <MessageCircle
                size={16}
                className="text-emerald-600 dark:text-emerald-400 group-hover:text-white transition shrink-0"
              />
              <section className="overflow-hidden">
                <p className="text-gray-400 text-[9px] uppercase font-bold group-hover:text-white/80">
                  WhatsApp
                </p>
                <p className="font-semibold text-gray-800 dark:text-gray-200 group-hover:text-white truncate">
                  Instant Live Chat
                </p>
              </section>
            </a>
          </section>
        </section>
      </section>
    </section>
  );
};

export default OrderSuccess;