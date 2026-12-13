"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CalendarDays, X } from "lucide-react";
import { DropdownDateTimePicker } from "@/components/booking/DropdownDateTimePicker";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { MagneticButton } from "@/components/animations/MagneticButton";
import { cn } from "@/lib/utils";

export const FloatingBooking = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (isOpen && services.length === 0) {
      const fetchServices = async () => {
        setLoading(true);
        try {
          const res = await fetch("/api/v1/services");
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data)) setServices(data);
          }
        } catch (err) {
          console.error("Failed to load services", err);
        } finally {
          setLoading(false);
        }
      };
      fetchServices();
    }
  }, [isOpen, services.length]);

  const groupedServices = services.reduce<Record<string, any[]>>((acc, svc) => {
    if (!acc[svc.category]) acc[svc.category] = [];
    acc[svc.category].push(svc);
    return acc;
  }, {});

  const handleContinue = () => {
    if (selectedServices.length > 0 && selectedDate && selectedTime) {
      router.push(`/booking?service=${encodeURIComponent(selectedServices.join(", "))}&date=${selectedDate}&time=${encodeURIComponent(selectedTime)}`);
      setIsOpen(false);
    }
  };

  return (
    <>
      <div className="fixed bottom-8 right-8 z-40">
        <MagneticButton strength={10}>
          <motion.button
            onClick={() => setIsOpen(true)}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            className="w-16 h-16 rounded-full bg-gradient-to-br from-[#FF85B8] via-[#F3D697] to-[#D4AF37] border-2 border-white/80 shadow-[0_8px_28px_rgba(255,107,174,0.45)] flex items-center justify-center animate-bob text-[#14070D] outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            aria-label="Book Now"
          >
            <CalendarDays size={28} />
          </motion.button>
        </MagneticButton>
      </div>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed bottom-0 left-0 right-0 sm:bottom-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 z-50 w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 md:p-8"
            >
              <button
                onClick={() => setIsOpen(false)}
                className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X size={20} />
              </button>

              <div className="mb-6">
                <h3 className="text-2xl font-serif text-charcoal font-bold mb-2">Cek Jadwal & Layanan</h3>
                <p className="text-sm text-gray-500 font-sans">
                  Pilih layanan, tanggal, dan waktu untuk melihat ketersediaan slot.
                </p>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-bold text-gray-700 mb-2 font-sans">
                  Pilih Layanan
                </label>
                <div className="border border-gray-200 rounded-xl max-h-48 overflow-y-auto bg-gray-50 p-2 space-y-2">
                  {loading && <p className="text-sm text-gray-500 text-center p-2">Memuat layanan...</p>}
                  {Object.entries(groupedServices).map(([cat, items]) => (
                    <div key={cat} className="space-y-1">
                      <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-2 pt-1">{cat}</div>
                      {items.map(svc => {
                        const isSelected = selectedServices.includes(svc.name);
                        const from = Number(svc.price_from || 0).toLocaleString("id-ID");
                        const isHairTreatment = cat === "Hair Treatment";
                        const to = (!isHairTreatment && svc.price_to && svc.price_to !== svc.price_from) ? Number(svc.price_to).toLocaleString("id-ID") : null;
                        const priceStr = to ? `${from} - ${to}` : from;
                        
                        return (
                          <label key={svc.id || svc.name} className={cn("flex items-center px-3 py-2 hover:bg-white rounded-lg cursor-pointer border transition-colors", isSelected ? "border-gold-metallic bg-gold-metallic/5" : "border-transparent")}>
                            <input 
                              type="checkbox" 
                              checked={isSelected}
                              onChange={() => {
                                if (isSelected) setSelectedServices(prev => prev.filter(s => s !== svc.name));
                                else setSelectedServices(prev => [...prev, svc.name]);
                              }}
                              className="mr-3 w-4 h-4 rounded border-gray-300 text-gold-metallic focus:ring-gold-metallic"
                            />
                            <div className="flex-1">
                              <span className="text-sm font-medium text-gray-700 block">{svc.name}</span>
                              <span className="text-xs text-gray-500 block">Rp {priceStr}</span>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mb-8">
                <DropdownDateTimePicker
                  selectedDate={selectedDate}
                  selectedTime={selectedTime}
                  onSelect={(d, t) => {
                    setSelectedDate(d);
                    setSelectedTime(t);
                  }}
                />
              </div>

              <Button
                variant="pink-metallic"
                className="w-full"
                disabled={selectedServices.length === 0 || !selectedDate || !selectedTime}
                onClick={handleContinue}
              >
                Lanjutkan Booking
              </Button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
