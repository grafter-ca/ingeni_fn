// components/home/HeroSection.tsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Store, Tag, Zap, ShieldCheck } from "lucide-react";
import Button from "../../components/ui/Button";
import { promoSlides } from "../../constants";
import VendorRequestModal from "../../components/common/VendorRequestModal";

const HeroSection = () => {
  const navigate = useNavigate();
  const [isVendorModalOpen, setIsVendorModalOpen] = useState(false);

  // Auto-slide state for the Right-Top promotional card
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % promoSlides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [promoSlides.length]);

  return (
    <section className="max-w-7xl mx-auto px-6 py-3 bg-white dark:bg-[#050505] transition-colors">

      {/* Main Grid Layout with fixed vertical rhythm to eliminate layout jumps */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6 items-stretch">

        {/* --- LEFT BOX: MAIN HERO BANNER (Spans 2 columns) --- */}
        <motion.section
          className="lg:col-span-2 relative rounded-3xl overflow-hidden border border-zinc-200 dark:border-white/15 flex flex-col justify-end p-6 md:p-8 min-h-90 md:min-h-95 shadow-2xl group bg-zinc-950"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Background Image with Brightness & Balanced Lighting */}
          <section className="absolute inset-0 z-0 bg-zinc-950">
            <img
              src="malindi-court.webp"
              alt="Ingeni Modern Market"
              width="800"
              height="500"
              fetchPriority="high"
              loading="eager"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 brightness-[0.75] contrast-[1.1]"
            />
            {/* Dark gradient overlay to keep text clearly readable */}
            <section className="absolute inset-0 bg-linear-to-t from-zinc-950 via-zinc-950/50 to-transparent" />
          </section>

          {/* Content with a reserved minimum layout box to prevent reflows */}
          <section className="relative z-10 space-y-3 max-w-xl min-h-40 flex flex-col justify-end">
            <h1 className="font-poppins font-bold text-2xl md:text-4xl text-white tracking-tight leading-tight drop-shadow-md">
              The whole local market, delivered to your door
            </h1>

            <p className="font-poppins font-light text-xs md:text-sm text-zinc-200 leading-relaxed drop-shadow">
             Skip crowded city trips and fragmented shops. Buy farm-fresh produce, local goods from verified vendors across any society in one single shared cart, paid securely with MoMo.
            </p>

            <section className="flex gap-3 pt-2 flex-wrap">
              <Button
                label="Start shopping"
                icon={ArrowRight}
                iconPosition="right"
                onClick={() => navigate("/products")}
                className="bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs py-2.5 px-5 rounded-xl transition shadow-lg shadow-blue-600/25 cursor-pointer"
              />
              <Button
                label="Become a Vendor"
                icon={Store}
                variant="outline"
                className="border-white/30 text-white hover:bg-white/10 font-mono text-xs py-2.5 px-5 rounded-xl transition cursor-pointer"
                onClick={() => setIsVendorModalOpen(true)}
              />
            </section>
          </section>
        </motion.section>

        {/* --- RIGHT COLUMN (2 Stacked Interactive Cards) --- */}
        <section className="flex flex-col gap-4 md:gap-5 justify-between">

          {/* TOP RIGHT: Auto-Sliding Promo Box */}
          <motion.section
            className="relative rounded-3xl overflow-hidden border border-zinc-200 dark:border-white/15 h-43.75 md:h-45 shadow-xl bg-zinc-950 flex flex-col justify-end p-5 transition-colors"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.section
                key={currentSlide}
                className="absolute inset-0 z-0 bg-zinc-950"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
              >
                <img
                  src={promoSlides[currentSlide].image}
                  alt={promoSlides[currentSlide].title}
                  width="400"
                  height="180"
                  className="w-full h-full object-cover brightness-[0.7] contrast-[1.05]"
                />
                <section className="absolute inset-0 bg-linear-to-t from-zinc-950 via-zinc-950/40 to-transparent" />
              </motion.section>
            </AnimatePresence>

            {/* Slide Badge */}
            <section className="absolute top-3 right-3 z-10 bg-black/50 backdrop-blur-md border border-white/20 px-2.5 py-1 rounded-full flex items-center gap-1.5 text-[10px] font-mono text-white">
              <Tag size={11} className="text-blue-400" />
              {promoSlides[currentSlide].tag}
            </section>

            <section className="relative z-10 space-y-1">
              <h3 className="font-poppins font-bold text-base text-white drop-shadow">
                {promoSlides[currentSlide].title}
              </h3>
              <p className="font-light text-[11px] text-zinc-200 drop-shadow">
                {promoSlides[currentSlide].subtitle}
              </p>

              {/* Pagination Dots */}
              <section className="flex gap-1.5 pt-1">
                {promoSlides.map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1 rounded-full transition-all duration-300 ${idx === currentSlide ? 'w-5 bg-blue-500' : 'w-1.5 bg-white/40'}`}
                  />
                ))}
              </section>
            </section>
          </motion.section>

          {/* BOTTOM RIGHT: Interactive Animated Asset / Feature Box */}
          <motion.section
            className="relative rounded-3xl overflow-hidden border border-zinc-200 dark:border-white/15 h-43.75 md:h-45 shadow-xl bg-zinc-50 dark:bg-[#0c0c0e] p-5 flex flex-col justify-between group cursor-pointer transition-colors"
            whileHover={{ scale: 1.02 }}
            transition={{ duration: 0.3 }}
            onClick={() => navigate("/products")}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {/* Background Glow Effect */}
            <section className="absolute -right-10 -bottom-10 w-32 h-32 bg-blue-600/10 dark:bg-blue-600/25 rounded-full blur-3xl pointer-events-none group-hover:bg-blue-600/20 dark:group-hover:bg-blue-600/40 transition-all" />

            <section className="flex items-center justify-between z-10">
              <div arial-label="security check icon" className="text-[10px] font-mono uppercase tracking-widest text-blue-600 dark:text-blue-400 font-semibold flex items-center gap-1.5">
                <ShieldCheck size={13} /> Secure MoMo Escrow
              </div>
              <div arial-label="flash icon" className="w-7 h-7 rounded-xl bg-blue-600/10 dark:bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover:rotate-12 transition-transform">
                <Zap size={14} />
              </div>
            </section>

            <section className="space-y-1 z-10">
              <h3 className="font-poppins font-bold text-zinc-900 dark:text-white text-sm">
                Pay with MoMo, Guaranteed
              </h3>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-300 font-light leading-relaxed">
                Funds remain safely protected in escrow until your order arrives securely at your door.
              </p>
            </section>

            <section className="flex items-center justify-between pt-2 border-t border-zinc-200 dark:border-white/10 text-xs font-mono text-blue-600 dark:text-blue-400 group-hover:text-blue-700 dark:group-hover:text-blue-300 z-10">
              <span>Explore Secure Pay</span>
              <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
            </section>
          </motion.section>

        </section>
      </section>

      {/* Render the Vendor Request Modal */}
      <VendorRequestModal
        isOpen={isVendorModalOpen}
        onClose={() => setIsVendorModalOpen(false)}
      />
    </section>
  );
};

export default HeroSection;
