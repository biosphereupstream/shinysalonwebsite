"use client";

import React from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import Image from "next/image";

type HeroProps = {
  content: {
    hero_title?: string;
    hero_subtitle?: string;
    hero_button_primary?: string;
    hero_button_secondary?: string;
    hero_image_1?: string;
    hero_image_2?: string;
    hero_image_3?: string;
  };
};

export const Hero = ({ content }: HeroProps) => {
  const titleText = content.hero_title || "Welcome to Shiny Salon";
  
  const images = [
    content.hero_image_1 || "https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=800&auto=format&fit=crop",
    content.hero_image_2 || "https://images.unsplash.com/photo-1595476108010-b4d1f10d5e43?q=80&w=800&auto=format&fit=crop",
    content.hero_image_3 || "https://images.unsplash.com/photo-1522337660859-02fbefca4702?q=80&w=800&auto=format&fit=crop"
  ].filter(Boolean);

  const [currentImg, setCurrentImg] = React.useState(0);

  React.useEffect(() => {
    if (images.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentImg((prev) => (prev + 1) % images.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [images.length]);

  return (
    <section className="relative w-full h-screen overflow-hidden flex items-center justify-center">
      {/* Background with Peach Gradient Overlay */}
      <div className="absolute inset-0 z-0">
        {images.map((img, idx) => (
          <motion.img
            key={img}
            src={img}
            alt={`Hero Background ${idx + 1}`}
            className="absolute inset-0 w-full h-full object-cover"
            initial={{ opacity: 0 }}
            animate={{ opacity: currentImg === idx ? 1 : 0 }}
            transition={{ duration: 1.5, ease: "easeInOut" }}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-peach-base/40 via-peach-warm/20 to-peach-base/60 mix-blend-multiply z-10" />
        <div className="absolute inset-0 bg-white/60 z-10" />
      </div>

      <div className="relative z-20 max-w-5xl mx-auto px-6 text-center mt-20 flex flex-col items-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.85, y: -15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="mb-6"
        >
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          >
            <Image src="/logo.png" alt="Shiny Salon Emblem" width={110} height={110} priority className="object-contain drop-shadow-xl" />
          </motion.div>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
          className="text-peach-deep font-accent italic text-xl md:text-2xl mb-3 tracking-wide"
        >
          {content.hero_subtitle || "Luminous Elegance."}
        </motion.p>
        
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-serif text-charcoal font-bold leading-tight mb-8"
        >
          {titleText}
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.55, ease: "easeOut" }}
        >
          <Link href="/booking">
            <Button size="lg" className="animate-pulse-gold shadow-lg shadow-[#D4AF37]/20 hover:scale-105 transition-transform duration-300">
              {content.hero_button_primary || "Book an Appointment"}
            </Button>
          </Link>
        </motion.div>
      </div>
    </section>
  );
};
