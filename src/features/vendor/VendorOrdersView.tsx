// components/vendor/VendorOrdersView.tsx
import { useState, useEffect, useMemo } from "react";
import {
  ShoppingCart,
  CheckCircle2,
  Clock,
  Truck,
  Search,
  CreditCard,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  Mail,
  Phone,
  MapPin,
  Store,
  Package,
  Smartphone,
  Banknote,
  Wallet,
  ExternalLink,
  Image as ImageIcon,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useOrderStore } from "../../store/useOrderStore";
import { useAuthState } from "../../context/AuthContext";

const VENDOR_ALLOWED_ROLES = new Set(["vendor", "admin", "super_admin"]);

type PaymentMethod =
  | "MOBILE_MONEY"
  | "CREDIT_CARD"
  | "CASH_ON_DELIVERY"
  | "WORKFORCE_WALLET";

const PAYMENT_METHODS: PaymentMethod[] = [
  "MOBILE_MONEY",
  "CREDIT_CARD",
  "CASH_ON_DELIVERY",
  "WORKFORCE_WALLET",
];

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  MOBILE_MONEY: "Mobile Money",
  CREDIT_CARD: "Credit Card",
  CASH_ON_DELIVERY: "Cash on Delivery",
  WORKFORCE_WALLET: "Workforce Wallet",
};

const getPaymentMethodLabel = (method?: string) => {
  if (!method) return "N/A";
  return (
    PAYMENT_METHOD_LABELS[method as PaymentMethod] || method.replaceAll("_", " ")
  );
};

interface OrderItem {
  id?: string;
  title?: string;
  quantity?: number;
  price?: number;
  priceAtPurchase?: number;
  commissionAmount?: number;
  commissionRate?: number;
  vendorEarnings?: number;
  location?: string;
  vendor?: {
    storeName?: string;
    address?: string;
  };
  product?: {
    title?: string;
    location?: string;
    store?: {
      name?: string;
    };
  };
}

interface PaymentRecord {
  paymentProofUrl?: string | null;
  transactionRef?: string | null;
  provider?: string | null;
  status?: string | null;
  amount?: number | string | null;
}

interface Order {
  id: string;
  orderNumber: string;
  createdAt?: string | number | Date;
  email?: string;
  customerEmail?: string;
  phoneNumber?: string;
  shippingAddress?: string;
  shippingFees?: number;
  paymentMethod?: PaymentMethod | string;
  paymentStatus?: string;
  paymentProofUrl?: string | null;
  paymentProof?: {
    url?: string | null;
    transactionRef?: string | null;
    provider?: string | null;
    status?: string | null;
    amount?: number | string | null;
  } | null;
  payment?: PaymentRecord | null;
  status: string;
  totalAmount?: number;
  taxAmount?: number;
  items?: OrderItem[];
}

const getPaymentProofUrl = (order?: Order | null): string | null => {
  if (!order) return null;
  const candidate =
    order.paymentProofUrl ||
    order.paymentProof?.url ||
    order.payment?.paymentProofUrl ||
    null;
  if (!candidate || typeof candidate !== "string") return null;
  const trimmed = candidate.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const isLikelyImageUrl = (url: string): boolean => {
  const clean = url.split("?")[0].toLowerCase();
  return (
    /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/.test(clean) ||
    clean.includes("/image/upload/") ||
    clean.startsWith("data:image/")
  );
};

export const VendorOrdersView = () => {
  const {
    filteredOrders,
    loading,
    fetchVendorOrders,
    updateOrderStatus,
    updatePaymentStatus,
    setStatusFilter,
    statusFilter,
    deleteOrder,
    removeOrder,
  } = useOrderStore() as any;

  const authState = useAuthState() as {
    user?: { id?: string; role?: string } | null;
    isLoading?: boolean;
    loading?: boolean;
  };
  const user = authState?.user ?? null;
  const isAuthLoading = Boolean(authState?.isLoading ?? authState?.loading);
  const normalizedRole = String(user?.role || "").toLowerCase();
  const canAccessVendorData =
    Boolean(user?.id) && VENDOR_ALLOWED_ROLES.has(normalizedRole);

  const [searchQuery, setSearchQuery] = useState("");
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<string>("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<Order | null>(
    null,
  );
  const [proofPreviewOrder, setProofPreviewOrder] = useState<Order | null>(null);
  const [proofZoomed, setProofZoomed] = useState(false);
  const itemsPerPage = 6;

  useEffect(() => {
    if (isAuthLoading || !canAccessVendorData) {
      return;
    }
    if (typeof fetchVendorOrders === "function") {
      void fetchVendorOrders();
    }
  }, [isAuthLoading, canAccessVendorData, fetchVendorOrders]);

  useEffect(() => {
    if (!proofPreviewOrder) {
      setProofZoomed(false);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProofPreviewOrder(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [proofPreviewOrder]);

  const handleStatusChange = (status: string) => {
    if (typeof setStatusFilter === "function") {
      setStatusFilter(status);
    }
    setCurrentPage(1);
  };

  const safeOrders: Order[] = useMemo(
    () => (Array.isArray(filteredOrders) ? filteredOrders : []),
    [filteredOrders],
  );

  const filteredOrdersList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return safeOrders.filter((order) => {
      if (
        paymentMethodFilter !== "ALL" &&
        order.paymentMethod !== paymentMethodFilter
      ) {
        return false;
      }

      if (!q) return true;

      const storeName = order?.items?.[0]?.vendor?.storeName || "";
      const methodLabel = getPaymentMethodLabel(order.paymentMethod).toLowerCase();
      const txRef = (
        order.paymentProof?.transactionRef ||
        order.payment?.transactionRef ||
        ""
      ).toLowerCase();

      return (
        (order?.orderNumber && order.orderNumber.toLowerCase().includes(q)) ||
        (order?.email && order.email.toLowerCase().includes(q)) ||
        (order?.customerEmail &&
          order.customerEmail.toLowerCase().includes(q)) ||
        (storeName && storeName.toLowerCase().includes(q)) ||
        methodLabel.includes(q) ||
        txRef.includes(q)
      );
    });
  }, [safeOrders, searchQuery, paymentMethodFilter]);

  const paymentMethodStats = useMemo(() => {
    return PAYMENT_METHODS.map((method) => {
      const matching = filteredOrdersList.filter(
        (order) => order.paymentMethod === method,
      );
      const paidMatching = matching.filter(
        (order) =>
          order.paymentStatus === "SUCCESS" && order.status !== "RETURNED",
      );

      const totalAmount = matching.reduce(
        (sum, order) => sum + Number(order.totalAmount || 0),
        0,
      );
      const paidAmount = paidMatching.reduce(
        (sum, order) => sum + Number(order.totalAmount || 0),
        0,
      );

      return {
        method,
        label: PAYMENT_METHOD_LABELS[method],
        orderVolume: matching.length,
        totalAmount,
        paidVolume: paidMatching.length,
        paidAmount,
      };
    });
  }, [filteredOrdersList]);

  const getMethodIcon = (method: PaymentMethod) => {
    switch (method) {
      case "MOBILE_MONEY":
        return <Smartphone size={14} className="text-amber-400" />;
      case "CREDIT_CARD":
        return <CreditCard size={14} className="text-blue-400" />;
      case "CASH_ON_DELIVERY":
        return <Banknote size={14} className="text-emerald-400" />;
      case "WORKFORCE_WALLET":
        return <Wallet size={14} className="text-purple-400" />;
    }
  };

  const totalPages = Math.ceil(filteredOrdersList.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const displayedOrders = filteredOrdersList.slice(
    startIndex,
    startIndex + itemsPerPage,
  );

  const handleDeleteOrder = async (orderId: string) => {
    if (
      window.confirm("Are you sure you want to delete this order record?")
    ) {
      const cancelFn = deleteOrder || removeOrder;
      if (typeof cancelFn === "function") {
        await cancelFn(orderId);
      }
      if (canAccessVendorData && typeof fetchVendorOrders === "function") {
        await fetchVendorOrders();
      }
    }
  };

  const previewProofUrl = getPaymentProofUrl(proofPreviewOrder);

  return (
    <section className="space-y-6 animate-fadeIn">
      {/* Page Header */}
      <section className="flex flex-col gap-4 pb-6 border-b border-white/10">
        <section>
          <section className="flex items-center gap-2 mb-1">
            <ShoppingCart size={14} className="text-blue-400" />
            <span className="text-[11px] font-mono uppercase tracking-widest text-blue-400">
              Ingeni Market · Order Fulfillment &amp; Store Ledger
            </span>
          </section>
          <h1 className="font-poppins font-bold text-2xl md:text-3xl text-white tracking-tight">
            Customer Orders
          </h1>
        </section>

        {/* Status Filter Pills */}
        <section className="flex items-center flex-wrap gap-1.5 bg-[#0c0c0e] p-1.5 rounded-2xl border border-white/10 overflow-x-auto">
          {[
            "all",
            "PENDING",
            "SHIPPED",
            "RETURNED",
            "PROCESSING",
            "DELIVERED",
            "CANCELLED",
          ].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => handleStatusChange(status)}
              className={`px-3 py-1.5 rounded-xl font-mono text-[11px] uppercase tracking-wider transition cursor-pointer whitespace-nowrap ${
                (statusFilter || "all").toLowerCase() === status.toLowerCase()
                  ? "bg-blue-600 text-white font-bold shadow-lg shadow-blue-600/25"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              {status}
            </button>
          ))}
        </section>
      </section>

      {/* Payment Method Volume & Amount Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {paymentMethodStats.map((stat) => {
          const active = paymentMethodFilter === stat.method;
          return (
            <button
              key={stat.method}
              type="button"
              onClick={() => {
                setPaymentMethodFilter((prev) =>
                  prev === stat.method ? "ALL" : stat.method,
                );
                setCurrentPage(1);
              }}
              className={`text-left p-4 rounded-2xl border transition cursor-pointer ${
                active
                  ? "bg-blue-500/10 border-blue-500/40"
                  : "bg-[#0c0c0e] border-white/10 hover:bg-white/2"
              }`}
            >
              <section className="flex items-center justify-between gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-gray-200">
                  {getMethodIcon(stat.method)}
                  {stat.label}
                </span>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-white/5 text-gray-300 border border-white/10">
                  {stat.orderVolume} {stat.orderVolume === 1 ? "order" : "orders"}
                </span>
              </section>
              <section className="font-poppins font-bold text-lg text-white">
                RWF {stat.totalAmount.toLocaleString()}
              </section>
              <section className="font-mono text-[10px] text-gray-400 mt-0.5">
                Paid: <span className="text-emerald-400">{stat.paidVolume}</span>{" "}
                (RWF {stat.paidAmount.toLocaleString()})
              </section>
            </button>
          );
        })}
      </section>

      {/* Search, Payment Method Filter & Stats info */}
      <section className="p-4 rounded-2xl bg-[#0c0c0e] border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg">
        <section className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full max-w-2xl">
          <section className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              type="text"
              placeholder="Search by order ID, email, store, tx ref, or method..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/3 border border-white/10 text-white font-mono text-xs focus:outline-none focus:border-blue-500/50 transition placeholder:text-gray-500"
            />
          </section>

          <select
            value={paymentMethodFilter}
            onChange={(e) => {
              setPaymentMethodFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="ALL" className="bg-[#0c0c0e] text-white">
              All Payment Methods
            </option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m} className="bg-[#0c0c0e] text-white">
                {PAYMENT_METHOD_LABELS[m]}
              </option>
            ))}
          </select>
        </section>

        <section className="font-mono text-xs text-gray-400 shrink-0">
          Showing{" "}
          <span className="text-white font-bold">
            {filteredOrdersList.length > 0 ? startIndex + 1 : 0}
          </span>
          -
          <span className="text-white font-bold">
            {Math.min(startIndex + itemsPerPage, filteredOrdersList.length)}
          </span>{" "}
          of{" "}
          <span className="text-white font-bold">
            {filteredOrdersList.length}
          </span>{" "}
          orders
        </section>
      </section>

      {/* Orders Table Container */}
      <section className="rounded-3xl bg-[#0c0c0e] border border-white/10 overflow-hidden shadow-xl">
        <section className="overflow-x-auto">
          <table className="w-full text-left border-collapse font-mono text-xs">
            <thead>
              <tr className="border-b border-white/10 text-gray-500 text-[10px] uppercase tracking-wider bg-white/1">
                <th className="py-4 px-5">Order / Date</th>
                <th className="py-4 px-5">Customer &amp; Address</th>
                <th className="py-4 px-5">Payment &amp; Method</th>
                <th className="py-4 px-5">Payment Proof</th>
                <th className="py-4 px-5">Net Earnings</th>
                <th className="py-4 px-5">Commission (8%)</th>
                <th className="py-4 px-5">Order Status</th>
                <th className="py-4 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <tr key={`skeleton-${index}`} className="animate-pulse">
                    <td className="py-4 px-5">
                      <section className="h-4 w-20 bg-white/10 rounded mb-1.5" />
                      <section className="h-3 w-14 bg-white/5 rounded" />
                    </td>
                    <td className="py-4 px-5">
                      <section className="h-4 w-36 bg-white/10 rounded mb-1.5" />
                      <section className="h-3 w-24 bg-white/5 rounded" />
                    </td>
                    <td className="py-4 px-5">
                      <section className="h-6 w-24 bg-white/10 rounded-full" />
                    </td>
                    <td className="py-4 px-5">
                      <section className="h-12 w-16 bg-white/10 rounded-xl" />
                    </td>
                    <td className="py-4 px-5">
                      <section className="h-4 w-20 bg-white/10 rounded mb-1" />
                      <section className="h-3 w-12 bg-white/5 rounded" />
                    </td>
                    <td className="py-4 px-5">
                      <section className="h-4 w-16 bg-white/10 rounded mb-1" />
                      <section className="h-3 w-10 bg-white/5 rounded" />
                    </td>
                    <td className="py-4 px-5">
                      <section className="space-y-2">
                        <section className="h-6 w-24 bg-white/10 rounded-full" />
                        <section className="h-6 w-28 bg-white/5 rounded-lg" />
                      </section>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <section className="flex items-center justify-end space-x-1.5">
                        <section className="h-8 w-8 bg-white/10 rounded-xl" />
                        <section className="h-8 w-8 bg-white/10 rounded-xl" />
                      </section>
                    </td>
                  </tr>
                ))
              ) : displayedOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="text-center py-16 text-gray-500 font-mono text-xs"
                  >
                    No orders matching your criteria found.
                  </td>
                </tr>
              ) : (
                displayedOrders.map((order) => {
                  const isPaid = order.paymentStatus === "SUCCESS";
                  const isDelivered = order.status === "DELIVERED";
                  const isReady = isPaid && isDelivered;

                  const total = Number(order.totalAmount || 0);
                  const firstItem = order.items?.[0];

                  const commissionRate = Number(firstItem?.commissionRate || 0.08);
                  const commission = Number(
                    firstItem?.commissionAmount || total * commissionRate,
                  );
                  const storedEarnings = Number(firstItem?.vendorEarnings || 0);
                  const netEarnings =
                    storedEarnings > 0 ? storedEarnings : total - commission;

                  const customerEmail =
                    order.email || order.customerEmail || "No email provided";
                  const proofUrl = getPaymentProofUrl(order);
                  const txRef =
                    order.paymentProof?.transactionRef ||
                    order.payment?.transactionRef;

                  return (
                    <tr key={order.id} className="hover:bg-white/2 transition">
                      <td className="py-4 px-5 font-bold text-white">
                        #{order.orderNumber}
                        <span className="block text-[10px] text-gray-500 font-normal">
                          {new Date(
                            order.createdAt || Date.now(),
                          ).toLocaleDateString()}
                        </span>
                      </td>

                      <td className="py-4 px-5">
                        <span className="text-gray-200 font-bold block">
                          {customerEmail}
                        </span>
                        <section className="flex items-center gap-2 mt-1.5 pt-1.5 border-t border-white/5 text-[10px]">
                          <span className="text-blue-400 font-semibold">
                            Location : {order.shippingAddress || "N/A"}
                          </span>
                        </section>
                      </td>

                      {/* Payment Method, Status Badge & Toggle Dropdown */}
                      <td className="py-4 px-5">
                        <section className="flex flex-col gap-1.5 items-start">
                          <span className="text-[10px] text-gray-300 font-semibold">
                            {getPaymentMethodLabel(order.paymentMethod)} · RWF{" "}
                            {total.toLocaleString()}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                              order.paymentStatus === "SUCCESS"
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                : order.paymentStatus === "FAILED"
                                  ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                                  : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                            }`}
                          >
                            <CreditCard size={10} />
                            {order.paymentStatus || "INITIALIZED"}
                          </span>

                          <select
                            value={order.paymentStatus || "INITIALIZED"}
                            onChange={(e) => {
                              if (typeof updatePaymentStatus === "function") {
                                void updatePaymentStatus(order.id, e.target.value);
                              }
                            }}
                            className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-[10px] text-white font-mono focus:outline-none focus:border-blue-500 cursor-pointer"
                          >
                            <option
                              value="INITIALIZED"
                              className="bg-[#0c0c0e] text-amber-400"
                            >
                              INITIALIZED
                            </option>
                            <option
                              value="PENDING"
                              className="bg-[#0c0c0e] text-amber-400"
                            >
                              PENDING
                            </option>
                            <option
                              value="SUCCESS"
                              className="bg-[#0c0c0e] text-emerald-400"
                            >
                              SUCCESS
                            </option>
                            <option
                              value="FAILED"
                              className="bg-[#0c0c0e] text-rose-400"
                            >
                              FAILED
                            </option>
                            <option
                              value="REFUNDED"
                              className="bg-[#0c0c0e] text-rose-400"
                            >
                              REFUNDED
                            </option>
                          </select>
                        </section>
                      </td>

                      {/* Clickable Payment Proof Column */}
                      <td className="py-4 px-5">
                        {proofUrl ? (
                          <button
                            type="button"
                            onClick={() => setProofPreviewOrder(order)}
                            title="Click to inspect payment proof clearly"
                            className="group relative flex items-center gap-2.5 p-1.5 pr-3 rounded-xl bg-white/5 hover:bg-blue-500/15 border border-white/10 hover:border-blue-500/40 transition cursor-pointer text-left"
                          >
                            {isLikelyImageUrl(proofUrl) ? (
                              <img
                                src={proofUrl}
                                alt={`Payment proof for ${order.orderNumber}`}
                                className="w-12 h-12 rounded-lg object-cover border border-white/10 shrink-0 group-hover:scale-105 transition"
                              />
                            ) : (
                              <span className="w-12 h-12 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
                                <ImageIcon size={18} />
                              </span>
                            )}
                            <span className="flex flex-col min-w-0">
                              <span className="text-[10px] font-bold text-blue-300 group-hover:text-white inline-flex items-center gap-1">
                                View Proof <ZoomIn size={11} />
                              </span>
                              {txRef && (
                                <span className="text-[9px] text-gray-400 truncate max-w-28">
                                  {txRef}
                                </span>
                              )}
                            </span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/3 border border-white/10 text-[10px] text-gray-500">
                            No proof
                          </span>
                        )}
                      </td>

                      {/* Net Earnings */}
                      <td className="py-4 px-5">
                        {isReady ? (
                          <section className="space-y-0.5">
                            <span className="text-emerald-400 font-bold">
                              RWF {netEarnings.toLocaleString()}
                            </span>
                            <span className="text-[9px] text-emerald-500/80 font-bold uppercase tracking-wider block">
                              ✓ Ready
                            </span>
                          </section>
                        ) : (
                          <section className="space-y-0.5">
                            <span className="text-gray-400 font-bold">
                              RWF {netEarnings.toLocaleString()}
                            </span>
                            <p className="text-amber-500/80 text-[9px] italic">
                              Locked (Pending)
                            </p>
                          </section>
                        )}
                      </td>

                      {/* Commission Breakdown */}
                      <td className="py-4 px-5">
                        <section className="space-y-0.5">
                          <span className="text-gray-400 font-bold">
                            RWF {commission.toLocaleString()}
                          </span>
                          <span className="text-[9px] text-gray-500 block">
                            {(commissionRate * 100).toFixed(0)}% Fee
                          </span>
                        </section>
                      </td>

                      {/* Fulfillment Status & Toggle Dropdown */}
                      <td className="py-4 px-5">
                        <section className="flex flex-col gap-1.5 items-start">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-semibold ${
                              order.status === "DELIVERED"
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                : order.status === "SHIPPED"
                                  ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                                  : order.status === "CANCELLED"
                                    ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                                    : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                            }`}
                          >
                            {order.status === "DELIVERED" ? (
                              <CheckCircle2 size={12} />
                            ) : order.status === "SHIPPED" ? (
                              <Truck size={12} />
                            ) : (
                              <Clock size={12} />
                            )}
                            {order.status}
                          </span>

                          <select
                            value={order.status}
                            onChange={(e) => {
                              if (typeof updateOrderStatus === "function") {
                                void updateOrderStatus(order.id, e.target.value);
                              }
                            }}
                            className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-[10px] text-white font-mono focus:outline-none focus:border-blue-500 cursor-pointer"
                          >
                            <option
                              value="PENDING"
                              className="bg-[#0c0c0e] text-amber-400"
                            >
                              PENDING
                            </option>
                            <option
                              value="PROCESSING"
                              className="bg-[#0c0c0e] text-amber-400"
                            >
                              PROCESSING
                            </option>
                            <option
                              value="SHIPPED"
                              className="bg-[#0c0c0e] text-blue-400"
                            >
                              SHIPPED
                            </option>
                            <option
                              value="DELIVERED"
                              className="bg-[#0c0c0e] text-emerald-400"
                            >
                              DELIVERED
                            </option>
                            <option
                              value="RETURNED"
                              className="bg-[#0c0c0e] text-emerald-400"
                            >
                              RETURNED
                            </option>
                            <option
                              value="CANCELLED"
                              className="bg-[#0c0c0e] text-rose-400"
                            >
                              CANCELLED
                            </option>
                          </select>
                        </section>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-5 text-right">
                        <section className="flex items-center justify-end space-x-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedOrderDetails(order)}
                            title="View Order Details & Customer Info"
                            className="p-2 rounded-xl bg-gray-500/10 text-gray-300 hover:bg-gray-500/20 hover:text-white transition cursor-pointer inline-flex items-center justify-center"
                          >
                            <Eye size={14} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(order.id)}
                            title="Delete Order"
                            className="p-2 rounded-xl bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 hover:text-white transition cursor-pointer inline-flex items-center justify-center"
                          >
                            <Trash2 size={14} />
                          </button>
                        </section>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </section>

        {/* Pagination Bar */}
        {!loading && filteredOrdersList.length > itemsPerPage && (
          <section className="flex items-center justify-between px-6 py-4 border-t border-white/10 bg-white/1">
            <section className="font-mono text-xs text-gray-400">
              Page <span className="text-white font-bold">{currentPage}</span> of{" "}
              <span className="text-white font-bold">{totalPages}</span>
            </section>
            <section className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                className="p-2 rounded-xl bg-white/5 border border-white/10 text-gray-300 hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() =>
                  setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                }
                className="p-2 rounded-xl bg-white/5 border border-white/10 text-gray-300 hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </section>
          </section>
        )}
      </section>

      {/* Payment Proof Lightbox Modal */}
      {proofPreviewOrder && previewProofUrl && (
        <section
          onClick={() => setProofPreviewOrder(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn"
        >
          <section
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[92vh] rounded-3xl bg-[#0c0c0e] border border-white/15 shadow-2xl overflow-hidden flex flex-col"
          >
            <section className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-white/10 font-mono text-xs">
              <div>
                <span className="text-[10px] uppercase tracking-widest text-blue-400 block">
                  Payment Proof Verification
                </span>
                <h3 className="font-poppins font-bold text-base text-white">
                  Order #{proofPreviewOrder.orderNumber}
                </h3>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Ref:{" "}
                  <span className="text-gray-200">
                    {proofPreviewOrder.paymentProof?.transactionRef ||
                      proofPreviewOrder.payment?.transactionRef ||
                      "N/A"}
                  </span>{" "}
                  · Status:{" "}
                  <span className="text-amber-300">
                    {proofPreviewOrder.paymentStatus || "PENDING"}
                  </span>
                </p>
              </div>

              <section className="flex items-center gap-2">
                {isLikelyImageUrl(previewProofUrl) && (
                  <button
                    type="button"
                    onClick={() => setProofZoomed((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 transition cursor-pointer"
                  >
                    {proofZoomed ? <ZoomOut size={14} /> : <ZoomIn size={14} />}
                    {proofZoomed ? "Fit" : "Zoom"}
                  </button>
                )}
                <a
                  href={previewProofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition"
                >
                  Open Original <ExternalLink size={14} />
                </a>
                <button
                  type="button"
                  onClick={() => setProofPreviewOrder(null)}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </section>
            </section>

            <section className="flex-1 overflow-auto p-6 bg-[#070709] flex items-center justify-center">
              {isLikelyImageUrl(previewProofUrl) ? (
                <img
                  src={previewProofUrl}
                  alt={`Payment proof for order ${proofPreviewOrder.orderNumber}`}
                  className={`rounded-2xl border border-white/10 transition-all ${
                    proofZoomed
                      ? "max-w-none w-[160%] h-auto cursor-zoom-out"
                      : "max-w-full max-h-[70vh] object-contain cursor-zoom-in"
                  }`}
                  onClick={() => setProofZoomed((prev) => !prev)}
                />
              ) : (
                <iframe
                  src={previewProofUrl}
                  title={`Payment proof document for order ${proofPreviewOrder.orderNumber}`}
                  className="w-full h-[68vh] rounded-2xl border border-white/10 bg-white"
                />
              )}
            </section>
          </section>
        </section>
      )}

      {/* Order Details Modal */}
      {selectedOrderDetails &&
        (() => {
          const detailCustEmail =
            selectedOrderDetails.email ||
            selectedOrderDetails.customerEmail ||
            "N/A";
          const detailCustPhone = selectedOrderDetails.phoneNumber || "N/A";
          const detailShippingAddr =
            selectedOrderDetails.shippingAddress || "N/A";
          const detailShippingFees = Number(
            selectedOrderDetails.shippingFees || 0,
          );

          const firstItem = selectedOrderDetails.items?.[0];
          const detailVendorStore = firstItem?.vendor?.storeName || "N/A";
          const detailStoreAddress = firstItem?.vendor?.address || "N/A";

          const totalAmt = Number(selectedOrderDetails.totalAmount || 0);
          const commissionRate = Number(firstItem?.commissionRate || 0.08);
          const commAmt = Number(
            firstItem?.commissionAmount || totalAmt * commissionRate,
          );
          const taxAmt = Number(selectedOrderDetails.taxAmount || 0);

          const storedEarnings = Number(firstItem?.vendorEarnings || 0);
          const netAmt =
            storedEarnings > 0 ? storedEarnings : totalAmt - commAmt;

          const orderItems = Array.isArray(selectedOrderDetails.items)
            ? selectedOrderDetails.items
            : [];

          const detailProofUrl = getPaymentProofUrl(selectedOrderDetails);
          const detailTxRef =
            selectedOrderDetails.paymentProof?.transactionRef ||
            selectedOrderDetails.payment?.transactionRef ||
            "N/A";
          const detailProvider =
            selectedOrderDetails.paymentProof?.provider ||
            selectedOrderDetails.payment?.provider ||
            getPaymentMethodLabel(selectedOrderDetails.paymentMethod);

          return (
            <section className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
              <section className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#0c0c0e] border border-white/10 shadow-2xl p-6 sm:p-8 space-y-6">
                <section className="flex items-center justify-between pb-4 border-b border-white/10">
                  <section>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-blue-400">
                      Detailed Invoice &amp; Summary
                    </span>
                    <h2 className="font-poppins font-bold text-xl text-white">
                      Order #{selectedOrderDetails.orderNumber}
                    </h2>
                  </section>
                  <button
                    type="button"
                    onClick={() => setSelectedOrderDetails(null)}
                    className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </section>

                <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-blue-950/10 border border-blue-500/20 font-mono text-xs">
                  <section className="flex items-center gap-3">
                    <section className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400">
                      <Store size={16} />
                    </section>
                    <section>
                      <span className="text-[10px] text-gray-500 block uppercase">
                        Vendor Store
                      </span>
                      <span className="text-white font-bold">
                        {detailVendorStore}
                      </span>
                    </section>
                  </section>
                  <section className="flex items-center gap-3">
                    <section className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400">
                      <Package size={16} />
                    </section>
                    <section>
                      <span className="text-[10px] text-gray-500 block uppercase">
                        Store Location
                      </span>
                      <span className="text-white font-bold">
                        {detailStoreAddress}
                      </span>
                    </section>
                  </section>
                </section>

                <section className="space-y-3">
                  <h3 className="font-poppins font-semibold text-sm text-gray-300 uppercase tracking-wider">
                    Customer Information
                  </h3>
                  <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-white/2 border border-white/10 font-mono text-xs">
                    <section className="flex items-center gap-2.5 text-gray-300">
                      <Mail size={14} className="text-blue-400 shrink-0" />
                      <span className="truncate">{detailCustEmail}</span>
                    </section>
                    <section className="flex items-center gap-2.5 text-gray-300">
                      <Phone size={14} className="text-emerald-400 shrink-0" />
                      <span>{detailCustPhone}</span>
                    </section>
                    <section className="flex items-center gap-2.5 text-gray-300 sm:col-span-2">
                      <MapPin size={14} className="text-amber-400 shrink-0" />
                      <span>{detailShippingAddr}</span>
                    </section>
                  </section>
                </section>

                {/* Payment Proof Verification Section */}
                <section className="space-y-3">
                  <section className="flex items-center justify-between gap-2">
                    <h3 className="font-poppins font-semibold text-sm text-gray-300 uppercase tracking-wider">
                      Payment Proof
                    </h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase border ${
                        selectedOrderDetails.paymentStatus === "SUCCESS"
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          : selectedOrderDetails.paymentStatus === "FAILED"
                            ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                            : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                      }`}
                    >
                      {selectedOrderDetails.paymentStatus || "INITIALIZED"}
                    </span>
                  </section>

                  <section className="p-4 rounded-2xl bg-white/2 border border-white/10 font-mono text-xs space-y-3">
                    {detailProofUrl ? (
                      <section className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        {isLikelyImageUrl(detailProofUrl) ? (
                          <button
                            type="button"
                            onClick={() =>
                              setProofPreviewOrder(selectedOrderDetails)
                            }
                            title="Click to inspect full-size proof"
                            className="group relative rounded-xl overflow-hidden border border-white/15 hover:border-blue-500/50 transition cursor-pointer shrink-0"
                          >
                            <img
                              src={detailProofUrl}
                              alt={`Payment proof for order ${selectedOrderDetails.orderNumber}`}
                              className="w-40 h-28 object-cover group-hover:scale-105 transition"
                            />
                            <span className="absolute inset-x-0 bottom-0 bg-black/75 text-white text-[10px] py-1 flex items-center justify-center gap-1">
                              <ZoomIn size={11} /> Inspect
                            </span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setProofPreviewOrder(selectedOrderDetails)
                            }
                            className="w-40 h-28 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-300 flex flex-col items-center justify-center gap-1.5 cursor-pointer shrink-0"
                          >
                            <ImageIcon size={22} />
                            <span className="text-[10px] font-bold">
                              Preview Proof
                            </span>
                          </button>
                        )}

                        <section className="space-y-1.5 min-w-0 flex-1">
                          <p className="text-gray-400">
                            Provider:{" "}
                            <span className="text-white font-bold">
                              {detailProvider}
                            </span>
                          </p>
                          <p className="text-gray-400">
                            Transaction Ref:{" "}
                            <span className="text-blue-300 font-bold">
                              {detailTxRef}
                            </span>
                          </p>
                          <p className="text-gray-500 break-all text-[11px]">
                            {detailProofUrl}
                          </p>
                          <section className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                setProofPreviewOrder(selectedOrderDetails)
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] transition cursor-pointer"
                            >
                              <ZoomIn size={12} /> Full-Screen Lightbox
                            </button>
                            <a
                              href={detailProofUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-gray-200 text-[11px] transition"
                            >
                              <ExternalLink size={12} /> Open Original
                            </a>
                          </section>
                        </section>
                      </section>
                    ) : (
                      <p className="text-gray-500">
                        No payment proof uploaded for this order yet.
                      </p>
                    )}
                  </section>
                </section>

                <section className="space-y-3">
                  <h3 className="font-poppins font-semibold text-sm text-gray-300 uppercase tracking-wider">
                    Order Items ({orderItems.length})
                  </h3>
                  <section className="rounded-2xl bg-white/2 border border-white/10 divide-y divide-white/5 font-mono text-xs">
                    {orderItems.length === 0 ? (
                      <section className="p-4 text-gray-500 text-center">
                        No line-item details attached to this order.
                      </section>
                    ) : (
                      orderItems.map((item, idx) => {
                        const title =
                          item.title ||
                          item.product?.title ||
                          `Item #${idx + 1}`;
                        const qty = Number(item.quantity || 1);
                        const unitPrice = Number(
                          item.priceAtPurchase ?? item.price ?? 0,
                        );
                        return (
                          <section
                            key={item.id || idx}
                            className="p-3.5 flex items-center justify-between gap-4"
                          >
                            <section>
                              <section className="text-white font-bold">
                                {title}
                              </section>
                              <section className="text-[11px] text-gray-500">
                                Qty: {qty} × RWF {unitPrice.toLocaleString()}
                              </section>
                            </section>
                            <section className="text-blue-400 font-bold">
                              RWF {(qty * unitPrice).toLocaleString()}
                            </section>
                          </section>
                        );
                      })
                    )}
                  </section>
                </section>

                <section className="p-4 rounded-2xl bg-blue-950/20 border border-blue-500/20 font-mono text-xs space-y-2">
                  <section className="flex justify-between text-gray-400">
                    <span>Payment Method:</span>
                    <span className="text-white font-bold">
                      {getPaymentMethodLabel(selectedOrderDetails.paymentMethod)}
                    </span>
                  </section>
                  <section className="flex justify-between text-gray-400">
                    <span>Total Gross Amount:</span>
                    <span className="text-white font-bold">
                      RWF {totalAmt.toLocaleString()}
                    </span>
                  </section>
                  <section className="flex justify-between text-gray-400">
                    <span>
                      Platform Commission ({(commissionRate * 100).toFixed(0)}%):
                    </span>
                    <span className="text-amber-400">
                      RWF {commAmt.toLocaleString()}
                    </span>
                  </section>
                  <section className="flex justify-between text-gray-400">
                    <span>VAT Taxes:</span>
                    <span className="text-amber-400">
                      RWF {taxAmt.toLocaleString()}
                    </span>
                  </section>
                  <section className="flex justify-between text-gray-400">
                    <span>Shipping Cost:</span>
                    <span className="text-amber-400">
                      RWF {detailShippingFees.toLocaleString()}
                    </span>
                  </section>
                  <section className="flex justify-between text-gray-300 pt-2 border-t border-white/10 font-bold text-sm">
                    <span>Vendor Net Payout:</span>
                    <span className="text-emerald-400">
                      RWF {netAmt.toLocaleString()}
                    </span>
                  </section>
                </section>

                <section className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setSelectedOrderDetails(null)}
                    className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-poppins font-semibold text-xs transition cursor-pointer"
                  >
                    Close
                  </button>
                </section>
              </section>
            </section>
          );
        })()}
    </section>
  );
};