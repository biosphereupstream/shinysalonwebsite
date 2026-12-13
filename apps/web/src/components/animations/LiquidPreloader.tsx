"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";

interface LiquidPreloaderProps {
  sceneReady?: boolean;
  onComplete?: () => void;
}

export const LiquidPreloader = ({ sceneReady = true, onComplete }: LiquidPreloaderProps) => {
  const [mounted, setMounted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setMounted(true);
    if (sessionStorage.getItem("shiny_preloader_seen")) {
      setIsLoading(false);
      onComplete?.();
      return;
    }

    sessionStorage.setItem("shiny_preloader_seen", "true");

    const minTimer = setTimeout(() => {
      setIsLoading(false);
      onComplete?.();
    }, 1250);

    return () => clearTimeout(minTimer);
  }, [onComplete, sceneReady]);

  useEffect(() => {
    if (isLoading && mounted) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isLoading, mounted]);

  if (!mounted) return null;

  return (
    <AnimatePresence>
      {isLoading && (
        <div className="fixed inset-0 z-[9999] pointer-events-none overflow-hidden">
          {/* Top White-to-Bright-Pink Metallic Silk Curtain */}
          <motion.div
            initial={{ y: 0 }}
            exit={{ y: "-100%" }}
            transition={{ duration: 0.9, ease: [0.77, 0, 0.175, 1] }}
            className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-[#FFFFFF] via-[#FFF6FA] to-[#FFB8D6]/85 shadow-[0_15px_35px_rgba(255,107,174,0.16)] pointer-events-auto"
          />

          {/* Bottom Gold-to-White Metallic Silk Curtain */}
          <motion.div
            initial={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.9, ease: [0.77, 0, 0.175, 1] }}
            className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-[#FFFFFF] via-[#FFF9EE] to-[#FFE6A3]/80 shadow-[0_-15px_35px_rgba(212,175,55,0.16)] pointer-events-auto"
          />

          {/* Glowing Gold Metallic Seam */}
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            exit={{ scaleX: 1.25, opacity: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="absolute top-1/2 left-0 right-0 h-[2px] -translate-y-1/2 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent z-10 shadow-[0_0_20px_rgba(212,175,55,0.9)]"
          />

          {/* Center Logo Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.08, filter: "blur(5px)" }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
            className="absolute inset-0 flex flex-col items-center justify-center z-20 pointer-events-auto select-none"
          >
            <div className="relative flex flex-col items-center">
              <motion.div
                animate={{ scale: [1, 1.1, 1], opacity: [0.4, 0.72, 0.4] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -inset-5 rounded-full bg-gradient-to-tr from-[#FF85B8]/40 via-[#FFFFFF]/60 to-[#FFE6A3]/50 blur-xl"
              />
              <div className="w-24 h-24 relative mb-3 drop-shadow-[0_10px_25px_rgba(255,107,174,0.3)]">
                <Image src="/logo.png" alt="Shiny Salon Logo" fill priority className="object-contain" />
              </div>
              <motion.h2
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12, duration: 0.45 }}
                className="font-serif text-xl font-bold tracking-[0.28em] text-[#14070D] uppercase"
              >
                Shiny Salon
              </motion.h2>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.25, duration: 0.45 }}
                className="font-accent italic text-sm tracking-[0.22em] text-[#D4AF37] mt-1"
              >
                Luminous Elegance
              </motion.p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
