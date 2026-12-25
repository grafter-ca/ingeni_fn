import { useState } from "react";
import { useVendorStore } from "../../../store/vendorStore";
import { Store, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

export const VendorForm = () => {
  const {
    formData,
    updateFormData,
    isEditing,
    setEditingVendor,
    addVendor,
    updateVendor,
    fetchVendors,
    fetchStorefrontMetrics,
  } = useVendorStore() as any;

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanStoreName = (formData?.storeName ?? "").trim();
    if (!cleanStoreName) {
      setErrorMessage("Store title / brand name is required.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    const payload = {
      ...formData,
      storeName: cleanStoreName,
      phone: (formData?.phone ?? "").trim(),
      momoCode: (formData?.momoCode ?? formData?.momo_code ?? "").trim() || null,
      address: (formData?.address ?? "").trim(),
      description: (formData?.description ?? "").trim(),
      isActive: formData?.isActive ?? true,
    };

    try {
      updateFormData(payload);

      if (isEditing && isEditing.id) {
        await updateVendor(isEditing.id, payload);
        toast.success(`Updated merchant profile "${cleanStoreName}".`);
      } else {
        await addVendor(payload);
        toast.success(`Provisioned merchant profile "${cleanStoreName}".`);
      }

      if (typeof fetchVendors === "function") {
        await fetchVendors();
      }
      if (typeof fetchStorefrontMetrics === "function") {
        await fetchStorefrontMetrics();
      }

      setEditingVendor(null);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to commit merchant configuration record.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-[#0a0a0a] border border-white/10 rounded-3xl p-6 shadow-xl space-y-6 max-w-3xl mx-auto">
      <section className="flex items-center justify-between border-b border-white/10 pb-4">
        <section className="flex items-center gap-3">
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              setErrorMessage(null);
              setEditingVendor(null);
            }}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-50 text-gray-300 transition-all cursor-pointer"
          >
            <ArrowLeft size={16} />
          </button>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Store className="text-blue-500" size={18} />
            {isEditing?.id
              ? `Edit Merchant: ${isEditing.storeName}`
              : "Provision New Merchant Account"}
          </h2>
        </section>
      </section>

      {errorMessage && (
        <section className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-medium">
          {errorMessage}
        </section>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <section className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Store Title / Brand Name *
            </label>
            <input
              type="text"
              required
              value={formData.storeName ?? ""}
              onChange={(e) => {
                if (errorMessage) setErrorMessage(null);
                updateFormData({ storeName: e.target.value });
              }}
              placeholder="e.g., Kigali Apex Hub"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 font-medium"
            />
          </section>

          <section className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Phone Number
            </label>
            <input
              type="text"
              value={formData.phone ?? ""}
              onChange={(e) => updateFormData({ phone: e.target.value })}
              placeholder="+250 780 000 000"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 font-medium"
            />
          </section>

          <section className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-400">
              MoMo Merchant Code
            </label>
            <input
              type="text"
              value={formData.momoCode ?? formData.momo_code ?? ""}
              onChange={(e) => updateFormData({ momoCode: e.target.value })}
              placeholder="e.g., 123456"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-blue-500 font-medium"
            />
          </section>

          <section className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Store Address
            </label>
            <input
              type="text"
              value={formData.address ?? ""}
              onChange={(e) => updateFormData({ address: e.target.value })}
              placeholder="Ex: Nyabugogo, Mumashyirahamwe"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 font-medium"
            />
          </section>
        </section>

        <section className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-gray-400">
            Store Overview / Description
          </label>
          <textarea
            rows={3}
            value={formData.description ?? ""}
            onChange={(e) => updateFormData({ description: e.target.value })}
            placeholder="Describe product categories, specialty lines, and fulfillment terms..."
            className="w-full bg-black/50 border border-white/10 rounded-xl p-4 text-xs text-white focus:outline-none focus:border-blue-500 font-medium resize-none"
          />
        </section>

        <section className="flex items-center gap-3 pt-2">
          <input
            type="checkbox"
            id="isActiveStore"
            checked={formData.isActive ?? true}
            onChange={(e) => updateFormData({ isActive: e.target.checked })}
            className="w-4 h-4 rounded border-white/10 bg-black/50 text-blue-600 focus:ring-0 cursor-pointer"
          />
          <label
            htmlFor="isActiveStore"
            className="text-xs font-bold text-gray-300 cursor-pointer"
          >
            Active Merchant Store Status
          </label>
        </section>

        <section className="flex items-center justify-end pt-4 border-t border-white/10">
          <section className="flex items-center gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setErrorMessage(null);
                setEditingVendor(null);
              }}
              className="px-4 py-2 bg-white/5 hover:bg-white/10 disabled:opacity-50 text-gray-300 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-lg flex items-center gap-2 disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <CheckCircle2 size={15} />
              )}
              {submitting
                ? "Saving..."
                : isEditing?.id
                ? "Update Merchant Profile"
                : "Create Merchant Profile"}
            </button>
          </section>
        </section>
      </form>
    </section>
  );
};