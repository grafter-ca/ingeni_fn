import { useEffect, useMemo, useState } from "react";
import { useOrderStore } from "../../../store/useOrderStore";
import { useAuthState } from "../../../context/AuthContext";
import {
  Loader2,
  ShieldAlert,
  FileText,
  ClipboardList,
  RefreshCw,
  Eye,
  Package,
  Store,
  DollarSign,
  CreditCard,
  CheckCircle2,
  Send,
  AlertCircle,
  Search,
  Download,
  Copy,
  ChevronLeft,
  ChevronRight,
  X,
  RotateCcw,
  Wallet,
  Banknote,
  Smartphone,
  Trash2,
  ExternalLink,
  Image as ImageIcon,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { Order, OrderItem } from "../../../types/api";
import toast from "react-hot-toast";

export type PaymentMethod =
  | "MOBILE_MONEY"
  | "CREDIT_CARD"
  | "CASH_ON_DELIVERY"
  | "WORKFORCE_WALLET";

interface EmailNotificationInfo {
  success: boolean;
  messageId: string | null;
  reason?: string;
}

const ADMIN_ALLOWED_ROLES = new Set(["admin", "super_admin"]);
const COMMISSION_RATE = 0.08;
const VENDOR_SHARE_RATE = 1 - COMMISSION_RATE; // 0.92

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

const STATUS_OPTIONS = [
  "ALL",
  "PENDING",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
];

const PAYMENT_STATUS_OPTIONS = [
  "INITIALIZED",
  "PENDING",
  "SUCCESS",
  "FAILED",
  "REFUNDED",
];

const PAGE_SIZE_OPTIONS = [10, 20, 50];

const formatRwf = (amount: number) =>
  new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: "RWF",
    maximumFractionDigits: 0,
  }).format(amount);

const getPaymentMethodLabel = (method?: string) => {
  if (!method) return "Unknown";
  return (
    PAYMENT_METHOD_LABELS[method as PaymentMethod] || method.replaceAll("_", " ")
  );
};

const getPaymentProofUrl = (order?: any | null): string | null => {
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

const getPaymentTxRef = (order?: any | null): string | null => {
  if (!order) return null;
  return (
    order.paymentProof?.transactionRef ||
    order.payment?.transactionRef ||
    order.transactionRef ||
    null
  );
};

const getPaymentProvider = (order?: any | null): string => {
  if (!order) return "N/A";
  return (
    order.paymentProof?.provider ||
    order.payment?.provider ||
    getPaymentMethodLabel(order.paymentMethod)
  );
};

const isLikelyImageUrl = (url: string): boolean => {
  const clean = url.split("?")[0].toLowerCase();
  return (
    /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/.test(clean) ||
    clean.includes("/image/upload/") ||
    clean.startsWith("data:image/")
  );
};

export default function AdminOrders() {
  const {
    fetchAllOrders,
    filteredOrders,
    statusFilter,
    deleteOrder,
    setStatusFilter,
    loading,
    error,
    updateOrderStatus,
    updatePaymentStatus,
  } = useOrderStore();

  const authState = useAuthState() as {
    user?: { id?: string; role?: string } | null;
    isLoading?: boolean;
    loading?: boolean;
  };
  const user = authState?.user ?? null;
  const isAuthLoading = Boolean(authState?.isLoading ?? authState?.loading);
  const normalizedRole = String(user?.role || "").toLowerCase();
  const canAccessAdminOrders =
    Boolean(user?.id) && ADMIN_ALLOWED_ROLES.has(normalizedRole);

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [proofPreviewOrder, setProofPreviewOrder] = useState<Order | null>(null);
  const [proofZoomed, setProofZoomed] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [updatingPaymentId, setUpdatingPaymentId] = useState<string | null>(
    null,
  );
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);
  const [lastEmailByOrderId, setLastEmailByOrderId] = useState<
    Record<string, EmailNotificationInfo>
  >({});

  // UX filters & pagination state
  const [searchQuery, setSearchQuery] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<string>("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    if (isAuthLoading || !canAccessAdminOrders) {
      return;
    }
    void fetchAllOrders();
  }, [isAuthLoading, canAccessAdminOrders, fetchAllOrders]);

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

  const getOrderCode = (order: Order) =>
    (order as any).orderNumber || `#${order.id.slice(-8).toUpperCase()}`;

  const getVendorLabel = (item: OrderItem) => {
    const vendorName = item.product?.vendor?.storeName;
    if (vendorName) return vendorName;
    if (item.vendorId) return `Vendor ${item.vendorId.slice(-4).toUpperCase()}`;
    return "Global Marketplace";
  };

  const resolveItemVendorDisplay = (
    item: any,
    order: any,
  ): { name: string; meta?: string } => {
    const orderVendors = Array.isArray(order?.vendors) ? order.vendors : [];
    const vendorId =
      item?.vendorId ||
      item?.product?.vendorId ||
      item?.vendor?.id ||
      item?.product?.vendor?.id;

    const matchedVendor = vendorId
      ? orderVendors.find((v: any) => v?.id === vendorId)
      : undefined;

    const vendorObj =
      item?.vendor || item?.product?.vendor || matchedVendor || undefined;

    const name =
      vendorObj?.businessName ||
      vendorObj?.storeName ||
      vendorObj?.name ||
      item?.vendorName ||
      item?.product?.vendorName ||
      order?.vendor?.businessName ||
      order?.vendor?.storeName ||
      order?.vendor?.name ||
      "Unassigned Vendor";

    const metaParts = [vendorObj?.phone, vendorObj?.email].filter(Boolean);
    const meta = metaParts.length > 0 ? metaParts.join(" · ") : undefined;

    return { name, meta };
  };

  const getOrderCommissionState = (order: Order) => {
    const total = Number(order.totalAmount || 0);
    const isReturned =
      order.status === "RETURNED" || order.paymentStatus === "REFUNDED";
    const isPaid = order.paymentStatus === "SUCCESS" && !isReturned;
    const isDelivered = order.status === "DELIVERED" && !isReturned;
    const isLocked = isPaid && isDelivered;

    const commission = isPaid ? total * COMMISSION_RATE : 0;
    const vendorPayout = isPaid ? total * VENDOR_SHARE_RATE : 0;

    return {
      total,
      isReturned,
      commission,
      vendorPayout,
      isPaid,
      isDelivered,
      isLocked,
    };
  };

  const searchedAndFilteredOrders = useMemo(() => {
    const base = Array.isArray(filteredOrders) ? filteredOrders : [];
    const q = searchQuery.trim().toLowerCase();

    return base.filter((order) => {
      if (paymentFilter !== "ALL" && order.paymentStatus !== paymentFilter) {
        return false;
      }

      if (
        paymentMethodFilter !== "ALL" &&
        (order as any).paymentMethod !== paymentMethodFilter
      ) {
        return false;
      }

      if (!q) return true;

      const orderCode = getOrderCode(order).toLowerCase();
      const idMatch = order.id.toLowerCase().includes(q);
      const customerName = (order.user?.name || "").toLowerCase();
      const email = (order.email || order.user?.email || "").toLowerCase();
      const phone = (order.phoneNumber || order.user?.phone || "").toLowerCase();
      const methodText = getPaymentMethodLabel(
        (order as any).paymentMethod,
      ).toLowerCase();
      const txRef = (getPaymentTxRef(order) || "").toLowerCase();
      const vendorNames = (order.items || [])
        .map((it) => getVendorLabel(it).toLowerCase())
        .join(" ");

      return (
        orderCode.includes(q) ||
        idMatch ||
        customerName.includes(q) ||
        email.includes(q) ||
        phone.includes(q) ||
        methodText.includes(q) ||
        txRef.includes(q) ||
        vendorNames.includes(q)
      );
    });
  }, [filteredOrders, searchQuery, paymentFilter, paymentMethodFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, paymentFilter, paymentMethodFilter, statusFilter, pageSize]);

  const totalItems = searchedAndFilteredOrders.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedOrders = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * pageSize;
    return searchedAndFilteredOrders.slice(startIndex, startIndex + pageSize);
  }, [searchedAndFilteredOrders, safeCurrentPage, pageSize]);

  const startItemNumber =
    totalItems === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1;
  const endItemNumber = Math.min(safeCurrentPage * pageSize, totalItems);

  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, idx) => idx + 1);
    }
    const pages: Array<number | "ellipsis"> = [1];
    const left = Math.max(2, safeCurrentPage - 1);
    const right = Math.min(totalPages - 1, safeCurrentPage + 1);

    if (left > 2) pages.push("ellipsis");
    for (let p = left; p <= right; p++) pages.push(p);
    if (right < totalPages - 1) pages.push("ellipsis");
    pages.push(totalPages);

    return pages;
  }, [safeCurrentPage, totalPages]);

  const notifyEmailResult = (
    orderId: string,
    emailNotification?: EmailNotificationInfo,
    customerEmail?: string | null,
  ) => {
    if (emailNotification) {
      setLastEmailByOrderId((prev) => ({
        ...prev,
        [orderId]: emailNotification,
      }));
    }

    if (emailNotification?.success) {
      toast.success(
        `Tracking email sent to ${customerEmail || "customer"}${
          emailNotification.messageId
            ? ` (${emailNotification.messageId.slice(0, 12)}...)`
            : ""
        }`,
      );
    } else if (!customerEmail) {
      toast("Updated (no customer email on order to notify).", { icon: "ℹ️" });
    } else if (emailNotification?.reason) {
      toast(`Updated (${emailNotification.reason}).`, { icon: "ℹ️" });
    }
  };

  const handleStatusChange = async (order: Order, nextStatus: string) => {
    setUpdatingId(order.id);
    try {
      const response: any = await updateOrderStatus(order.id, nextStatus);
      if (selectedOrder?.id === order.id) {
        setSelectedOrder((prev) =>
          prev ? { ...prev, status: nextStatus as Order["status"] } : prev,
        );
      }
      toast.success(`Order fulfillment set to ${nextStatus}.`);
      notifyEmailResult(
        order.id,
        response?.emailNotification,
        order.email || order.user?.email,
      );
    } catch {
      toast.error(
        "Failed to modify dispatch execution status routing parameters.",
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handlePaymentStatusChange = async (
    order: Order,
    nextPaymentStatus: string,
  ) => {
    setUpdatingPaymentId(order.id);
    try {
      const response: any = await updatePaymentStatus(
        order.id,
        nextPaymentStatus,
      );
      if (selectedOrder?.id === order.id) {
        setSelectedOrder((prev) =>
          prev
            ? {
                ...prev,
                paymentStatus: nextPaymentStatus as Order["paymentStatus"],
              }
            : prev,
        );
      }
      toast.success(`Payment status updated to ${nextPaymentStatus}.`);
      notifyEmailResult(
        order.id,
        response?.emailNotification,
        order.email || order.user?.email,
      );
    } catch {
      toast.error("Failed to modify payment state validation record.");
    } finally {
      setUpdatingPaymentId(null);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!window.confirm("Are you sure you want to cancel/remove this order?")) {
      return;
    }
    setDeletingOrderId(orderId);
    try {
      await deleteOrder(orderId);
      if (selectedOrder?.id === orderId) {
        setSelectedOrder(null);
      }
      toast.success("Order record removed.");
    } catch {
      toast.error("Failed to remove order record.");
    } finally {
      setDeletingOrderId(null);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Copied ${code}`);
    } catch {
      toast.error("Unable to copy to clipboard.");
    }
  };

  const handleExportCsv = () => {
    if (searchedAndFilteredOrders.length === 0) {
      toast("No orders to export for the active filter.", { icon: "ℹ️" });
      return;
    }

    const escapeCell = (val: unknown) =>
      `"${String(val ?? "").replace(/"/g, '""')}"`;

    const headers = [
      "Order Code",
      "Customer",
      "Email",
      "Phone",
      "Payment Method",
      "Payment Proof URL",
      "Transaction Ref",
      "Total (RWF)",
      "Returned / Refunded",
      "Paid Order",
      "Delivered",
      "Commission 8% (RWF)",
      "Vendor Net 92% (RWF)",
      "Payment Status",
      "Fulfillment Status",
    ];

    const rows = searchedAndFilteredOrders.map((order) => {
      const state = getOrderCommissionState(order);
      return [
        getOrderCode(order),
        order.user?.name || "Guest Checkout",
        order.email || order.user?.email || "N/A",
        order.phoneNumber || order.user?.phone || "N/A",
        getPaymentMethodLabel((order as any).paymentMethod),
        getPaymentProofUrl(order) || "",
        getPaymentTxRef(order) || "",
        state.total,
        state.isReturned ? "YES" : "NO",
        state.isPaid ? "YES" : "NO",
        state.isDelivered ? "YES" : "NO",
        state.commission,
        state.vendorPayout,
        order.paymentStatus,
        order.status,
      ]
        .map(escapeCell)
        .join(",");
    });

    const csv =
      "data:text/csv;charset=utf-8," +
      [headers.map(escapeCell).join(","), ...rows].join("\n");
    const uri = encodeURI(csv);
    const link = document.createElement("a");
    link.setAttribute("href", uri);
    link.setAttribute("download", `Admin_Orders_${statusFilter}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Exported ${searchedAndFilteredOrders.length} orders to CSV.`);
  };

  const paymentMethodStats = useMemo(() => {
    return PAYMENT_METHODS.map((method) => {
      const matching = searchedAndFilteredOrders.filter(
        (order) => (order as any).paymentMethod === method,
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
  }, [searchedAndFilteredOrders]);

  const summary = useMemo(() => {
    const totalOrders = searchedAndFilteredOrders.length;

    const returnedOrders = searchedAndFilteredOrders.filter(
      (order) =>
        order.status === "RETURNED" || order.paymentStatus === "REFUNDED",
    );
    const returnedVolume = returnedOrders.reduce(
      (sum, order) => sum + Number(order.totalAmount || 0),
      0,
    );

    const paidOrders = searchedAndFilteredOrders.filter(
      (order) =>
        order.paymentStatus === "SUCCESS" && order.status !== "RETURNED",
    );
    const paidVolume = paidOrders.reduce(
      (sum, order) => sum + Number(order.totalAmount || 0),
      0,
    );

    const lockedOrders = paidOrders.filter(
      (order) => order.status === "DELIVERED",
    );
    const lockedRevenue = lockedOrders.reduce(
      (sum, order) => sum + Number(order.totalAmount || 0),
      0,
    );

    const lockedCommission = lockedRevenue * COMMISSION_RATE;
    const paidCommissionPipeline = paidVolume * COMMISSION_RATE;
    const pendingOrders = searchedAndFilteredOrders.filter(
      (order) => order.status?.toLowerCase() === "pending",
    ).length;

    return {
      totalOrders,
      returnedOrdersCount: returnedOrders.length,
      returnedVolume,
      paidOrdersCount: paidOrders.length,
      lockedOrdersCount: lockedOrders.length,
      paidVolume,
      lockedCommission,
      paidCommissionPipeline,
      pendingOrders,
    };
  }, [searchedAndFilteredOrders]);

  const getMethodIcon = (method: PaymentMethod) => {
    switch (method) {
      case "MOBILE_MONEY":
        return <Smartphone size={15} className="text-amber-400" />;
      case "CREDIT_CARD":
        return <CreditCard size={15} className="text-blue-400" />;
      case "CASH_ON_DELIVERY":
        return <Banknote size={15} className="text-emerald-400" />;
      case "WORKFORCE_WALLET":
        return <Wallet size={15} className="text-purple-400" />;
    }
  };

  const getStatusBadgeClass = (status?: string) => {
    const baseline =
      "px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ";
    switch (status?.toLowerCase()) {
      case "pending":
        return (
          baseline +
          "bg-amber-500/10 text-amber-500 border border-amber-500/20"
        );
      case "processing":
        return (
          baseline + "bg-blue-500/10 text-blue-400 border border-blue-500/20"
        );
      case "shipped":
        return (
          baseline +
          "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
        );
      case "delivered":
        return (
          baseline +
          "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
        );
      case "returned":
        return (
          baseline +
          "bg-orange-500/10 text-orange-400 border border-orange-500/20"
        );
      case "cancelled":
        return (
          baseline + "bg-rose-500/10 text-rose-500 border border-rose-500/20"
        );
      default:
        return (
          baseline + "bg-zinc-800 text-zinc-400 border border-zinc-700"
        );
    }
  };

  const getPaymentBadgeClass = (status?: string) => {
    const baseline =
      "px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ";
    switch (status) {
      case "SUCCESS":
        return (
          baseline +
          "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
        );
      case "INITIALIZED":
      case "PENDING":
        return (
          baseline +
          "bg-amber-500/10 text-amber-400 border border-amber-500/20"
        );
      case "REFUNDED":
        return (
          baseline +
          "bg-orange-500/10 text-orange-400 border border-orange-500/20"
        );
      case "FAILED":
        return (
          baseline + "bg-rose-500/10 text-rose-400 border border-rose-500/20"
        );
      default:
        return (
          baseline + "bg-zinc-800 text-zinc-400 border border-zinc-700"
        );
    }
  };

  const buildVendorBreakdown = (order: Order) => {
    const grouped = new Map<
      string,
      { vendorName: string; revenue: number; items: OrderItem[] }
    >();
    const safeItems = order?.items || [];

    safeItems.forEach((item) => {
      const vendorId = item.vendorId || item.product?.vendor?.id || "global";
      const vendorName = getVendorLabel(item);
      const current = grouped.get(vendorId) || {
        vendorName,
        revenue: 0,
        items: [],
      };
      current.revenue +=
        Number(item.priceAtPurchase || 0) * Number(item.quantity || 0);
      current.items.push(item);
      grouped.set(vendorId, current);
    });

    return Array.from(grouped.values());
  };

  const previewProofUrl = getPaymentProofUrl(proofPreviewOrder);

  return (
    <section className="py-6 max-w-7xl mx-auto min-h-screen text-zinc-100 relative">
      {/* Header section */}
      <section className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-end mb-8">
        <section>
          <h1 className="text-3xl uppercase font-extrabold text-zinc-100 tracking-tight flex items-center gap-3">
            <ClipboardList className="text-emerald-500" size={32} /> Logistics &amp;
            Commission Ledger
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            Monitor Ingeni Market orders, payment method volumes &amp; amounts,
            payment proofs, returned/refunded volume, and 8% commission on paid
            orders.
          </p>
        </section>

        <section className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-2 bg-zinc-900 text-zinc-300 px-4 py-2 rounded-2xl hover:bg-zinc-800 active:scale-95 transition-all text-xs font-semibold border border-zinc-800 shadow-sm cursor-pointer"
          >
            <Download size={14} className="text-emerald-400" /> Export CSV
          </button>

          <button
            type="button"
            onClick={() => void fetchAllOrders()}
            className="flex items-center gap-2 bg-zinc-900 text-zinc-300 px-4 py-2 rounded-2xl hover:bg-zinc-800 active:scale-95 transition-all text-xs font-semibold border border-zinc-800 shadow-sm cursor-pointer"
          >
            <RefreshCw
              size={14}
              className={loading ? "animate-spin text-emerald-500" : ""}
            />{" "}
            Sync Database
          </button>
        </section>
      </section>

      {/* Summary Stat Cards */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <section className="rounded-3xl border border-zinc-800 bg-zinc-900/50 backdrop-blur-md p-5 shadow-sm">
          <section className="flex items-center gap-2 text-zinc-400 text-xs uppercase tracking-wider font-medium">
            <DollarSign size={16} className="text-emerald-500" /> Paid Volume
          </section>
          <section className="mt-3 text-2xl font-extrabold text-zinc-100">
            {formatRwf(summary.paidVolume)}
          </section>
          <p className="text-[11px] text-zinc-500 mt-1">
            {summary.paidOrdersCount} of {summary.totalOrders} matching orders
          </p>
        </section>

        <section className="rounded-3xl border border-zinc-800 bg-zinc-900/50 backdrop-blur-md p-5 shadow-sm">
          <section className="flex items-center gap-2 text-zinc-400 text-xs uppercase tracking-wider font-medium">
            <CreditCard size={16} className="text-emerald-500" /> Locked Fee
            (8%)
          </section>
          <section className="mt-3 text-2xl font-extrabold text-emerald-400">
            {formatRwf(summary.lockedCommission)}
          </section>
          <p className="text-[11px] text-zinc-500 mt-1">
            {summary.lockedOrdersCount} paid &amp; delivered
          </p>
        </section>

        <section className="rounded-3xl border border-zinc-800 bg-zinc-900/50 backdrop-blur-md p-5 shadow-sm">
          <section className="flex items-center gap-2 text-zinc-400 text-xs uppercase tracking-wider font-medium">
            <Package size={16} className="text-blue-400" /> Pipeline Fee (8%)
          </section>
          <section className="mt-3 text-2xl font-extrabold text-blue-400">
            {formatRwf(summary.paidCommissionPipeline)}
          </section>
          <p className="text-[11px] text-zinc-500 mt-1">
            Across active SUCCESS orders
          </p>
        </section>

        <section className="rounded-3xl border border-zinc-800 bg-zinc-900/50 backdrop-blur-md p-5 shadow-sm">
          <section className="flex items-center gap-2 text-zinc-400 text-xs uppercase tracking-wider font-medium">
            <RotateCcw size={16} className="text-orange-400" /> Returned
            Volume
          </section>
          <section className="mt-3 text-2xl font-extrabold text-orange-400">
            {formatRwf(summary.returnedVolume)}
          </section>
          <p className="text-[11px] text-zinc-500 mt-1">
            {summary.returnedOrdersCount} returned / refunded
          </p>
        </section>

        <section className="rounded-3xl border border-zinc-800 bg-zinc-900/50 backdrop-blur-md p-5 shadow-sm">
          <section className="flex items-center gap-2 text-zinc-400 text-xs uppercase tracking-wider font-medium">
            <Store size={16} className="text-amber-500" /> Pending Fulfillment
          </section>
          <section className="mt-3 text-2xl font-extrabold text-amber-500">
            {summary.pendingOrders}
          </section>
          <p className="text-[11px] text-zinc-500 mt-1">
            Awaiting dispatch / delivery
          </p>
        </section>
      </section>

      {/* Payment Method Volume & Amount Breakdown */}
      <section className="mb-6">
        <section className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Order Volume &amp; Amount by Payment Method
          </h2>
          {paymentMethodFilter !== "ALL" && (
            <button
              type="button"
              onClick={() => setPaymentMethodFilter("ALL")}
              className="text-xs text-emerald-400 hover:underline cursor-pointer"
            >
              Clear payment method filter
            </button>
          )}
        </section>

        <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {paymentMethodStats.map((stat) => {
            const isSelected = paymentMethodFilter === stat.method;
            return (
              <button
                type="button"
                key={stat.method}
                onClick={() =>
                  setPaymentMethodFilter((prev) =>
                    prev === stat.method ? "ALL" : stat.method,
                  )
                }
                className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                  isSelected
                    ? "border-emerald-500 bg-emerald-500/10"
                    : "border-zinc-800 bg-zinc-900/50 hover:bg-zinc-900/80"
                }`}
              >
                <section className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-200">
                    {getMethodIcon(stat.method)}
                    {stat.label}
                  </span>
                  <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300">
                    {stat.orderVolume}{" "}
                    {stat.orderVolume === 1 ? "order" : "orders"}
                  </span>
                </section>

                <section className="mt-2.5 text-xl font-extrabold text-zinc-100">
                  {formatRwf(stat.totalAmount)}
                </section>

                <section className="mt-1 text-[11px] text-zinc-400">
                  Paid:{" "}
                  <strong className="text-emerald-400">
                    {stat.paidVolume}
                  </strong>{" "}
                  ({formatRwf(stat.paidAmount)})
                </section>
              </button>
            );
          })}
        </section>
      </section>

      {/* Search, Payment Method & Payment Status Filter Bar */}
      <section className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 mb-4">
        <section className="relative flex-1 max-w-md">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order #, customer, email, phone, tx ref, or store..."
            className="w-full bg-zinc-900/80 border border-zinc-800 rounded-2xl pl-10 pr-9 py-2.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500 transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </section>

        <section className="flex items-center gap-2.5 flex-wrap">
          <select
            value={paymentMethodFilter}
            onChange={(e) => setPaymentMethodFilter(e.target.value)}
            className="bg-zinc-900/80 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            <option value="ALL">All Payment Methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                Method: {PAYMENT_METHOD_LABELS[m]}
              </option>
            ))}
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="bg-zinc-900/80 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            <option value="ALL">All Payment States</option>
            {PAYMENT_STATUS_OPTIONS.map((p) => (
              <option key={p} value={p}>
                Payment: {p}
              </option>
            ))}
          </select>

          <select
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            className="bg-zinc-900/80 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size} / page
              </option>
            ))}
          </select>
        </section>
      </section>

      {/* Status Filter Tabs */}
      <section className="flex flex-wrap gap-2 mb-6 border-b border-zinc-800 pb-4">
        {STATUS_OPTIONS.map((tab) => (
          <button
            type="button"
            key={tab}
            onClick={() => setStatusFilter(tab === "ALL" ? "all" : tab)}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              statusFilter === (tab === "ALL" ? "all" : tab)
                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-900/20"
                : "bg-zinc-900 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 border border-zinc-800"
            }`}
          >
            {tab}
          </button>
        ))}
      </section>

      {error && (
        <section className="p-4 mb-6 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm flex items-center gap-2">
          <ShieldAlert size={18} /> {error}
        </section>
      )}

      {/* Main Table Container */}
      <section className="bg-zinc-900/50 backdrop-blur-md rounded-3xl shadow-sm border border-zinc-800 overflow-hidden">
        {loading && paginatedOrders.length === 0 ? (
          <section className="p-20 flex flex-col items-center justify-center text-zinc-500 gap-3">
            <Loader2 className="animate-spin text-emerald-500" size={36} />
            <p className="text-sm font-medium text-zinc-400">
              Loading transactional registers...
            </p>
          </section>
        ) : paginatedOrders.length === 0 ? (
          <section className="p-20 text-center text-zinc-500 space-y-3">
            <FileText className="mx-auto text-zinc-600" size={48} />
            <p className="text-sm font-medium">
              No order files match the active search or status filters.
            </p>
            {(searchQuery ||
              paymentFilter !== "ALL" ||
              paymentMethodFilter !== "ALL" ||
              statusFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setPaymentFilter("ALL");
                  setPaymentMethodFilter("ALL");
                  setStatusFilter("all");
                }}
                className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 cursor-pointer"
              >
                Reset All Filters
              </button>
            )}
          </section>
        ) : (
          <>
            <section className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-900/80 border-b border-zinc-800 text-xs font-bold uppercase text-zinc-400 tracking-wider">
                    <th className="p-4">Order / Customer</th>
                    <th className="p-4">Total Amount</th>
                    <th className="p-4">Payment Proof</th>
                    <th className="p-4">Payment</th>
                    <th className="p-4">Fulfillment</th>
                    <th className="p-4">Commission (8%) &amp; Payout</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 text-sm">
                  {paginatedOrders.map((order) => {
                    const state = getOrderCommissionState(order);
                    const emailInfo = lastEmailByOrderId[order.id];
                    const orderCode = getOrderCode(order);
                    const method = (order as any).paymentMethod as
                      | PaymentMethod
                      | undefined;
                    const proofUrl = getPaymentProofUrl(order);
                    const txRef = getPaymentTxRef(order);

                    return (
                      <tr
                        key={order.id}
                        className="hover:bg-zinc-800/40 transition-colors group"
                      >
                        <td className="p-4">
                          <section className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-zinc-200">
                              {orderCode}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleCopyCode(orderCode)}
                              className="text-zinc-500 hover:text-zinc-200 cursor-pointer"
                              title="Copy Order Code"
                            >
                              <Copy size={12} />
                            </button>
                          </section>
                          <section className="text-xs text-zinc-300 font-medium mt-1">
                            {order.user?.name || "Guest Checkout"}
                          </section>
                          <section className="text-[11px] text-zinc-500">
                            {order.email || order.user?.email || "No email"}
                          </section>
                        </td>

                        <td className="p-4 font-mono text-xs">
                          <section className="font-bold text-zinc-100">
                            {formatRwf(state.total)}
                          </section>
                          <section className="text-[11px] text-zinc-400 mt-0.5">
                            {getPaymentMethodLabel(method)}
                          </section>
                        </td>

                        {/* Clickable Payment Proof Column */}
                        <td className="p-4 text-xs">
                          {proofUrl ? (
                            <button
                              type="button"
                              onClick={() => setProofPreviewOrder(order)}
                              title="Click to inspect payment proof clearly"
                              className="group/proof flex items-center gap-2.5 p-1.5 pr-3 rounded-xl bg-zinc-800/70 hover:bg-emerald-500/15 border border-zinc-700 hover:border-emerald-500/40 transition cursor-pointer text-left"
                            >
                              {isLikelyImageUrl(proofUrl) ? (
                                <img
                                  src={proofUrl}
                                  alt={`Payment proof for ${orderCode}`}
                                  className="w-11 h-11 rounded-lg object-cover border border-zinc-700 shrink-0 group-hover/proof:scale-105 transition"
                                />
                              ) : (
                                <span className="w-11 h-11 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                                  <ImageIcon size={17} />
                                </span>
                              )}
                              <span className="flex flex-col min-w-0">
                                <span className="text-[11px] font-bold text-emerald-300 group-hover/proof:text-white inline-flex items-center gap-1">
                                  View Proof <ZoomIn size={11} />
                                </span>
                                {txRef && (
                                  <span className="text-[10px] font-mono text-zinc-400 truncate max-w-[110px]">
                                    {txRef}
                                  </span>
                                )}
                              </span>
                            </button>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-zinc-800/50 border border-zinc-800 text-[11px] text-zinc-500">
                              No proof
                            </span>
                          )}
                        </td>

                        <td className="p-4">
                          <section className="flex flex-col gap-1.5 items-start">
                            <span
                              className={getPaymentBadgeClass(
                                order.paymentStatus,
                              )}
                            >
                              {order.paymentStatus || "INITIALIZED"}
                            </span>
                            <select
                              disabled={updatingPaymentId === order.id}
                              value={order.paymentStatus || "INITIALIZED"}
                              onChange={(e) =>
                                void handlePaymentStatusChange(
                                  order,
                                  e.target.value,
                                )
                              }
                              className="bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 text-[11px] text-zinc-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
                            >
                              {PAYMENT_STATUS_OPTIONS.map((p) => (
                                <option key={p} value={p}>
                                  {p}
                                </option>
                              ))}
                            </select>
                          </section>
                        </td>

                        <td className="p-4">
                          <section className="flex flex-col gap-1.5 items-start">
                            <span className={getStatusBadgeClass(order.status)}>
                              {order.status}
                            </span>
                            <select
                              disabled={updatingId === order.id}
                              value={order.status}
                              onChange={(e) =>
                                void handleStatusChange(order, e.target.value)
                              }
                              className="bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 text-[11px] text-zinc-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
                            >
                              {STATUS_OPTIONS.filter((s) => s !== "ALL").map(
                                (st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ),
                              )}
                            </select>
                            {emailInfo && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-zinc-400">
                                {emailInfo.success ? (
                                  <CheckCircle2
                                    size={11}
                                    className="text-emerald-400"
                                  />
                                ) : (
                                  <AlertCircle
                                    size={11}
                                    className="text-amber-400"
                                  />
                                )}
                                {emailInfo.success ? "Email sent" : "No email"}
                              </span>
                            )}
                          </section>
                        </td>

                        <td className="p-4 font-mono text-xs">
                          {state.isReturned ? (
                            <span className="text-orange-400 font-semibold">
                              Returned / Refunded
                            </span>
                          ) : state.isPaid ? (
                            <section className="space-y-0.5">
                              <section className="text-emerald-400 font-bold">
                                Fee: {formatRwf(state.commission)}
                              </section>
                              <section className="text-zinc-300">
                                Net: {formatRwf(state.vendorPayout)}
                              </section>
                              <section className="text-[10px] text-zinc-500">
                                {state.isLocked
                                  ? "Locked (Delivered)"
                                  : "Awaiting Delivery"}
                              </section>
                            </section>
                          ) : (
                            <span className="text-zinc-500">
                              Pending payment
                            </span>
                          )}
                        </td>

                        <td className="p-4 text-right">
                          <section className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(order)}
                              className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition cursor-pointer"
                              title="View Order Details"
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              type="button"
                              disabled={deletingOrderId === order.id}
                              onClick={() => void handleDeleteOrder(order.id)}
                              className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition cursor-pointer disabled:opacity-50"
                              title="Delete / Cancel Order"
                            >
                              {deletingOrderId === order.id ? (
                                <Loader2 size={15} className="animate-spin" />
                              ) : (
                                <Trash2 size={15} />
                              )}
                            </button>
                          </section>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>

            {/* Pagination Bar */}
            <section className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 border-t border-zinc-800 bg-zinc-900/40 text-xs">
              <section className="text-zinc-400">
                Showing{" "}
                <span className="font-bold text-zinc-200">
                  {startItemNumber}
                </span>
                –
                <span className="font-bold text-zinc-200">
                  {endItemNumber}
                </span>{" "}
                of{" "}
                <span className="font-bold text-zinc-200">{totalItems}</span>{" "}
                orders
              </section>

              <section className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safeCurrentPage <= 1}
                  onClick={() =>
                    setCurrentPage((p) => Math.max(1, p - 1))
                  }
                  className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 disabled:opacity-40 cursor-pointer"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={15} />
                </button>

                {pageNumbers.map((page, idx) =>
                  page === "ellipsis" ? (
                    <span
                      key={`ellipsis-${idx}`}
                      className="px-2 text-zinc-500"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      type="button"
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                        safeCurrentPage === page
                          ? "bg-emerald-600 text-white"
                          : "bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                      }`}
                    >
                      {page}
                    </button>
                  ),
                )}

                <button
                  type="button"
                  disabled={safeCurrentPage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 disabled:opacity-40 cursor-pointer"
                  aria-label="Next page"
                >
                  <ChevronRight size={15} />
                </button>
              </section>
            </section>
          </>
        )}
      </section>

      {/* Payment Proof Lightbox Modal */}
      {proofPreviewOrder && previewProofUrl && (
        <section
          onClick={() => setProofPreviewOrder(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
        >
          <section
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[92vh] rounded-3xl bg-zinc-950 border border-zinc-800 shadow-2xl overflow-hidden flex flex-col"
          >
            <section className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-zinc-800 text-xs">
              <div>
                <span className="text-[10px] uppercase tracking-widest text-emerald-400 font-bold block">
                  Admin Payment Proof Verification
                </span>
                <h3 className="text-base font-bold text-white">
                  Order {getOrderCode(proofPreviewOrder)}
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Ref:{" "}
                  <span className="text-zinc-200 font-mono">
                    {getPaymentTxRef(proofPreviewOrder) || "N/A"}
                  </span>{" "}
                  · Payment State:{" "}
                  <span className="text-amber-300 font-semibold">
                    {proofPreviewOrder.paymentStatus || "INITIALIZED"}
                  </span>
                </p>
              </div>

              <section className="flex items-center gap-2">
                {isLikelyImageUrl(previewProofUrl) && (
                  <button
                    type="button"
                    onClick={() => setProofZoomed((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 cursor-pointer"
                  >
                    {proofZoomed ? <ZoomOut size={14} /> : <ZoomIn size={14} />}
                    {proofZoomed ? "Fit" : "Zoom"}
                  </button>
                )}
                <a
                  href={previewProofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                >
                  Open Original <ExternalLink size={14} />
                </a>
                <button
                  type="button"
                  onClick={() => setProofPreviewOrder(null)}
                  className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </section>
            </section>

            <section className="flex-1 overflow-auto p-6 bg-black flex items-center justify-center">
              {isLikelyImageUrl(previewProofUrl) ? (
                <img
                  src={previewProofUrl}
                  alt={`Payment proof for ${getOrderCode(proofPreviewOrder)}`}
                  onClick={() => setProofZoomed((prev) => !prev)}
                  className={`rounded-2xl border border-zinc-800 transition-all ${
                    proofZoomed
                      ? "max-w-none w-[160%] h-auto cursor-zoom-out"
                      : "max-w-full max-h-[70vh] object-contain cursor-zoom-in"
                  }`}
                />
              ) : (
                <iframe
                  src={previewProofUrl}
                  title={`Payment proof document for ${getOrderCode(proofPreviewOrder)}`}
                  className="w-full h-[68vh] rounded-2xl border border-zinc-800 bg-white"
                />
              )}
            </section>
          </section>
        </section>
      )}

      {/* Order Details Modal */}
      {selectedOrder &&
        (() => {
          const detailProofUrl = getPaymentProofUrl(selectedOrder);
          const detailTxRef = getPaymentTxRef(selectedOrder) || "N/A";
          const detailProvider = getPaymentProvider(selectedOrder);
          const vendorGroups = buildVendorBreakdown(selectedOrder);
          const state = getOrderCommissionState(selectedOrder);

          return (
            <section
              onClick={() => setSelectedOrder(null)}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
            >
              <section
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-zinc-900 border border-zinc-800 p-6 shadow-2xl space-y-6"
              >
                <section className="flex items-center justify-between pb-4 border-b border-zinc-800">
                  <section>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                      Order Inspection &amp; Audit
                    </span>
                    <h2 className="text-xl font-extrabold text-white">
                      {getOrderCode(selectedOrder)}
                    </h2>
                  </section>
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </section>

                <section className="grid sm:grid-cols-2 gap-4 text-xs font-mono">
                  <section className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800 space-y-1">
                    <section className="text-zinc-500 uppercase text-[10px]">
                      Customer
                    </section>
                    <section className="text-zinc-100 font-bold">
                      {selectedOrder.user?.name || "Guest Checkout"}
                    </section>
                    <section className="text-zinc-400">
                      {selectedOrder.email || selectedOrder.user?.email || "N/A"}
                    </section>
                    <section className="text-zinc-400">
                      {selectedOrder.phoneNumber ||
                        selectedOrder.user?.phone ||
                        "N/A"}
                    </section>
                  </section>

                  <section className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800 space-y-1">
                    <section className="text-zinc-500 uppercase text-[10px]">
                      Settlement &amp; Channel
                    </section>
                    <section className="text-zinc-100 font-bold">
                      {getPaymentMethodLabel(
                        (selectedOrder as any).paymentMethod,
                      )}
                    </section>
                    <section className="text-zinc-400">
                      Payment: {selectedOrder.paymentStatus || "INITIALIZED"}
                    </section>
                    <section className="text-zinc-400">
                      Fulfillment: {selectedOrder.status}
                    </section>
                  </section>
                </section>

                {/* Payment Proof Verification Section */}
                <section className="space-y-2.5">
                  <section className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Payment Proof
                    </h3>
                    <span
                      className={getPaymentBadgeClass(
                        selectedOrder.paymentStatus,
                      )}
                    >
                      {selectedOrder.paymentStatus || "INITIALIZED"}
                    </span>
                  </section>

                  <section className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800 text-xs font-mono space-y-3">
                    {detailProofUrl ? (
                      <section className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        {isLikelyImageUrl(detailProofUrl) ? (
                          <button
                            type="button"
                            onClick={() => setProofPreviewOrder(selectedOrder)}
                            title="Click to inspect full-size proof"
                            className="group relative rounded-xl overflow-hidden border border-zinc-700 hover:border-emerald-500/60 cursor-pointer shrink-0"
                          >
                            <img
                              src={detailProofUrl}
                              alt={`Payment proof for ${getOrderCode(selectedOrder)}`}
                              className="w-40 h-28 object-cover group-hover:scale-105 transition"
                            />
                            <span className="inset-x-0 bottom-0 absolute bg-black/75 text-white text-[10px] py-1 flex items-center justify-center gap-1">
                              <ZoomIn size={11} /> Inspect
                            </span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setProofPreviewOrder(selectedOrder)}
                            className="w-40 h-28 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex flex-col items-center justify-center gap-1.5 cursor-pointer shrink-0"
                          >
                            <ImageIcon size={22} />
                            <span className="text-[10px] font-bold">
                              Preview Proof
                            </span>
                          </button>
                        )}

                        <section className="space-y-1.5 min-w-0 flex-1">
                          <p className="text-zinc-400">
                            Provider:{" "}
                            <span className="text-white font-bold">
                              {detailProvider}
                            </span>
                          </p>
                          <p className="text-zinc-400">
                            Transaction Ref:{" "}
                            <span className="text-emerald-300 font-bold">
                              {detailTxRef}
                            </span>
                          </p>
                          <p className="text-zinc-500 break-all text-[11px]">
                            {detailProofUrl}
                          </p>
                          <section className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setProofPreviewOrder(selectedOrder)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              <ZoomIn size={12} /> Full-Screen Lightbox
                            </button>
                            <a
                              href={detailProofUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px]"
                            >
                              <ExternalLink size={12} /> Open Original
                            </a>
                          </section>
                        </section>
                      </section>
                    ) : (
                      <p className="text-zinc-500">
                        No payment proof uploaded for this order yet.
                      </p>
                    )}
                  </section>
                </section>

                <section className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                    <Send size={13} className="text-emerald-400" /> Items &amp;
                    Vendor Attribution
                  </h3>
                  <section className="divide-y divide-zinc-800 rounded-2xl bg-zinc-950/60 border border-zinc-800">
                    {(selectedOrder.items || []).map((item, idx) => {
                      const vendorInfo = resolveItemVendorDisplay(
                        item,
                        selectedOrder,
                      );
                      const lineTotal =
                        Number(item.priceAtPurchase || 0) *
                        Number(item.quantity || 1);
                      return (
                        <section
                          key={item.id || idx}
                          className="p-3.5 flex items-center justify-between gap-4 text-xs font-mono"
                        >
                          <section>
                            <section className="font-bold text-zinc-100">
                              {item.product?.title || `Item #${idx + 1}`}
                            </section>
                            <section className="text-zinc-400 text-[11px]">
                              Store: {vendorInfo.name}
                              {vendorInfo.meta ? ` (${vendorInfo.meta})` : ""}
                            </section>
                            <section className="text-zinc-500 text-[11px]">
                              Qty: {item.quantity || 1} ×{" "}
                              {formatRwf(Number(item.priceAtPurchase || 0))}
                            </section>
                          </section>
                          <section className="font-bold text-emerald-400">
                            {formatRwf(lineTotal)}
                          </section>
                        </section>
                      );
                    })}
                  </section>
                </section>

                <section className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Vendor Breakdown
                  </h3>
                  <section className="grid sm:grid-cols-2 gap-3 text-xs font-mono">
                    {vendorGroups.map((v) => (
                      <section
                        key={v.vendorName}
                        className="p-3 rounded-2xl bg-zinc-950/60 border border-zinc-800 flex items-center justify-between"
                      >
                        <span className="text-zinc-200 font-semibold">
                          {v.vendorName}
                        </span>
                        <span className="text-emerald-400 font-bold">
                          {formatRwf(v.revenue)}
                        </span>
                      </section>
                    ))}
                  </section>
                </section>

                <section className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800 text-xs font-mono space-y-2">
                  <section className="flex justify-between text-zinc-400">
                    <span>Gross Order Total:</span>
                    <span className="text-white font-bold">
                      {formatRwf(state.total)}
                    </span>
                  </section>
                  <section className="flex justify-between text-zinc-400">
                    <span>Platform Commission (8%):</span>
                    <span className="text-emerald-400 font-bold">
                      {formatRwf(state.commission)}
                    </span>
                  </section>
                  <section className="flex justify-between text-zinc-400">
                    <span>Vendor Net Share (92%):</span>
                    <span className="text-blue-400 font-bold">
                      {formatRwf(state.vendorPayout)}
                    </span>
                  </section>
                </section>

                <section className="flex justify-end pt-3 border-t border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="px-5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-white cursor-pointer"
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
}