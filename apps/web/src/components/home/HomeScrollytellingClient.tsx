"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { ArrowDown, ArrowRight, CalendarDays, Sparkles, Clock, MessageCircle } from "lucide-react";
import { LiquidPreloader } from "@/components/animations/LiquidPreloader";
import { MagneticButton } from "@/components/animations/MagneticButton";
import { TiltCard3D } from "@/components/animations/TiltCard3D";
import { Navbar } from "@/components/layout/Navbar";
import { FloatingBooking } from "@/components/sections/FloatingBooking";
import { Button } from "@/components/ui/Button";

gsap.registerPlugin(ScrollTrigger);

const ShinyStage3D = dynamic(
  () => import("@/components/three/ShinyStage3D").then((m) => m.ShinyStage3D),
  { ssr: false }
);

interface HomeServiceCard {
  title: string;
  desc: string;
}

interface HomeScrollytellingClientProps {
  content: Record<string, string>;
  homeServices: HomeServiceCard[];
}

const CHAPTERS = [
  { id: "hero", label: "01", name: "Shiny Salon" },
  { id: "treatment", label: "02", name: "Cut & Treatment" },
  { id: "keratin", label: "03", name: "Keratin Silk" },
  { id: "coloring", label: "04", name: "Prismatic Color" },
  { id: "portal", label: "05", name: "Reservasi" },
];

export function HomeScrollytellingClient({
  content,
  homeServices,
}: HomeScrollytellingClientProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<number>(0);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [sceneReady, setSceneReady] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);

  const whatsappNum = (content.contact_whatsapp || "085811467467")
    .replace(/\D/g, "")
    .replace(/^0/, "62");
  const instagramUrl =
    content.contact_instagram ||
    "https://www.instagram.com/shiny.salonciteureup?igsh=ZmlnMGcwY3d2NXk3";

  // Smooth pointer & touch tracking without React re-renders
  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) {
        pointerRef.current.x = (e.touches[0].clientX / window.innerWidth) * 2 - 1;
        pointerRef.current.y = -(e.touches[0].clientY / window.innerHeight) * 2 + 1;
      }
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, []);

  // Sync Lenis Smooth Scroll + Master GSAP ScrollTrigger Timeline
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lenis: Lenis | null = null;
    let rafCallback: ((time: number) => void) | null = null;

    if (!reduced) {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });

      lenis.on("scroll", ScrollTrigger.update);
      rafCallback = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(rafCallback);
      gsap.ticker.lagSmoothing(0);
    }

    const ctx = gsap.context(() => {
      if (!containerRef.current) return;
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.6,
        onUpdate: (self) => {
          progressRef.current = self.progress;
          const idx = Math.min(
            CHAPTERS.length - 1,
            Math.floor(self.progress * CHAPTERS.length + 0.15)
          );
          setActiveChapter((prev) => (prev === idx ? prev : idx));
        },
      });
    }, containerRef);

    return () => {
      ctx.revert();
      if (rafCallback) gsap.ticker.remove(rafCallback);
      lenis?.destroy();
    };
  }, []);

  const svc1 = homeServices[0] || {
    title: "Cut & Blow · Hair Treatment",
    desc: "Cut, Cuci, Blow, Catok, Creambath, Hair Mask & Hair Spa Keratin.",
  };
  const svc2 = homeServices[1] || {
    title: "Keratin Treat",
    desc: "Perawatan Keratin Smoothing dan Filler untuk rambut lurus sehat berkilau seperti sutra.",
  };
  const svc3 = homeServices[2] || {
    title: "Hair Coloring",
    desc: "Seluruh Rambut, Bleaching, Peekaboo, Highlight, dan Ombre dengan hasil memukau.",
  };

  return (
    <main ref={containerRef} className="relative min-h-screen text-[#14070D] overflow-x-clip">
      <LiquidPreloader sceneReady={sceneReady} onComplete={() => setIntroDone(true)} />
      <Navbar />

      {/* Persistent Full-Viewport 3D Animatic Canvas */}
      <ShinyStage3D
        progressRef={progressRef}
        pointerRef={pointerRef}
        introDone={introDone}
        onReady={() => setSceneReady(true)}
      />

      {/* Right-Edge Chapter Progress Rail (Desktop) */}
      <aside className="fixed right-6 top-1/2 -translate-y-1/2 z-30 hidden lg:flex flex-col items-end gap-3 pointer-events-auto">
        {CHAPTERS.map((ch, idx) => (
          <a
            key={ch.id}
            href={`#${ch.id}`}
            className="group flex items-center gap-2.5 text-xs font-sans tracking-widest uppercase"
          >
            <span
              className={`transition-all duration-300 ${
                activeChapter === idx
                  ? "opacity-100 text-[#14070D] font-bold"
                  : "opacity-0 group-hover:opacity-80 text-[#14070D]/70"
              }`}
            >
              {ch.name}
            </span>
            <span
              className={`block rounded-full transition-all duration-300 ${
                activeChapter === idx
                  ? "w-8 h-2 bg-gradient-to-r from-[#FF6BAE] to-[#D4AF37] shadow-[0_0_12px_rgba(255,107,174,0.65)]"
                  : "w-2.5 h-2.5 bg-[#14070D]/25 group-hover:bg-[#FF85B8]"
              }`}
            />
          </a>
        ))}
      </aside>

      {/* =================================================================
          CHAPTER 1: HERO SHOWCASE (0% - 18%)
         ================================================================= */}
      <section
        id="hero"
        className="relative z-10 min-h-screen flex flex-col items-center justify-center px-6 pt-28 pb-16 text-center"
      >
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.15 }}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white/80 backdrop-blur-md border border-white shadow-[0_8px_30px_rgba(255,133,184,0.2)] mb-6"
        >
          <Sparkles size={15} className="text-[#D4AF37]" />
          <span className="text-xs font-sans font-bold tracking-[0.22em] uppercase text-[#14070D]">
            Luxury Hair &amp; Beauty Studio · Bogor
          </span>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.28 }}
          className="font-accent italic text-2xl md:text-3xl text-[#C85A8B] tracking-wide mb-3 drop-shadow-sm"
        >
          {content.hero_subtitle || "Luminous Elegance."}
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.95, delay: 0.38, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-4xl text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-serif font-bold tracking-tight text-[#14070D] leading-[1.06] mb-8 drop-shadow-[0_6px_28px_rgba(255,255,255,0.95)]"
        >
          {content.hero_title || "Welcome to Shiny Salon"}
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.55 }}
          className="flex flex-wrap items-center justify-center gap-4"
        >
          <MagneticButton>
            <Link href="/booking">
              <Button
                size="lg"
                variant="pink-metallic"
                className="px-10 shadow-[0_14px_35px_rgba(255,107,174,0.38)] border border-white/70"
              >
                {content.hero_button_primary || "Book an Appointment"}
                <ArrowRight size={18} />
              </Button>
            </Link>
          </MagneticButton>

          <MagneticButton strength={6}>
            <Link href="/services">
              <Button
                size="lg"
                variant="outline"
                className="bg-white/80 backdrop-blur-md border-[#D4AF37]/50 text-[#14070D] hover:bg-white"
              >
                Lihat Daftar Harga
              </Button>
            </Link>
          </MagneticButton>
        </motion.div>

        <motion.a
          href="#treatment"
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          className="mt-16 inline-flex flex-col items-center gap-2 text-xs font-sans uppercase tracking-[0.24em] text-[#14070D]/65 hover:text-[#14070D] transition-colors"
        >
          <span>Scroll untuk Menjelajahi</span>
          <ArrowDown size={16} className="text-[#D4AF37]" />
        </motion.a>
      </section>

      {/* =================================================================
          CHAPTER 2: CUT & BLOW · HAIR TREATMENT (18% - 38%)
         ================================================================= */}
      <section
        id="treatment"
        className="relative z-10 min-h-screen flex items-center px-6 py-24"
      >
        <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6">
            <TiltCard3D className="p-8 md:p-11">
              <div className="inline-flex items-center gap-2 text-xs font-sans font-bold tracking-[0.22em] uppercase text-[#C85A8B] mb-4">
                <span className="h-[2px] w-7 bg-gradient-to-r from-[#FF6BAE] to-[#D4AF37]" />
                Chapter 02 · Hydra-Silk Care
              </div>
              <h2 className="text-3xl md:text-5xl font-serif font-bold text-[#14070D] mb-4 leading-tight">
                {svc1.title}
              </h2>
              <p className="text-base md:text-lg text-[#2F2F2F]/85 font-sans leading-relaxed mb-6">
                {svc1.desc}
              </p>
              <div className="flex flex-wrap gap-2 mb-8">
                {["Cut & Blow", "Creambath", "Hair Mask", "Hair Spa Keratin"].map((tag) => (
                  <span
                    key={tag}
                    className="px-3.5 py-1.5 rounded-full text-xs font-sans font-semibold bg-gradient-to-r from-[#FFF5F9] to-[#FFF9EB] border border-[#FFB8D6]/70 text-[#14070D]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <MagneticButton strength={7}>
                  <Link href="/booking">
                    <Button variant="primary" size="md">
                      Booking Hair Treatment <ArrowRight size={16} />
                    </Button>
                  </Link>
                </MagneticButton>
                <Link
                  href="/services"
                  className="text-sm font-sans font-semibold text-[#14070D] underline decoration-[#D4AF37] underline-offset-4 hover:text-[#C85A8B]"
                >
                  Mulai dari Rp 35K →
                </Link>
              </div>
            </TiltCard3D>
          </div>
          <div className="hidden lg:block lg:col-span-6" />
        </div>
      </section>

      {/* =================================================================
          CHAPTER 3: KERATIN SMOOTHING & FILLER (38% - 58%)
         ================================================================= */}
      <section
        id="keratin"
        className="relative z-10 min-h-screen flex items-center px-6 py-24"
      >
        <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="hidden lg:block lg:col-span-6" />
          <div className="lg:col-span-6">
            <TiltCard3D className="p-8 md:p-11">
              <div className="inline-flex items-center gap-2 text-xs font-sans font-bold tracking-[0.22em] uppercase text-[#B38728] mb-4">
                <span className="h-[2px] w-7 bg-gradient-to-r from-[#D4AF37] to-[#FF6BAE]" />
                Chapter 03 · Liquid Mirror Sheen
              </div>
              <h2 className="text-3xl md:text-5xl font-serif font-bold text-[#14070D] mb-4 leading-tight">
                {svc2.title}
              </h2>
              <p className="text-base md:text-lg text-[#2F2F2F]/85 font-sans leading-relaxed mb-6">
                {svc2.desc}
              </p>
              <div className="mb-8 rounded-2xl bg-gradient-to-r from-[#FFFFFF] via-[#FFF0F7] to-[#FFF7E2] p-4 border border-[#F3D697]/70">
                <div className="flex justify-between text-xs font-sans font-bold uppercase tracking-wider text-[#14070D] mb-2">
                  <span>Smoothing &amp; Filler Keratin</span>
                  <span className="text-[#B38728]">Kilau Sutra Maksimal</span>
                </div>
                <div className="h-2 rounded-full bg-white overflow-hidden">
                  <div className="h-full w-full bg-gradient-to-r from-[#FF85B8] via-[#FFFFFF] to-[#D4AF37] animate-shimmer" style={{ backgroundSize: "200% 100%" }} />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <MagneticButton strength={7}>
                  <Link href="/booking?service=Smoothing%20Keratin">
                    <Button variant="gold" size="md">
                      Reservasi Keratin <ArrowRight size={16} />
                    </Button>
                  </Link>
                </MagneticButton>
                <Link
                  href="/services"
                  className="text-sm font-sans font-semibold text-[#14070D] underline decoration-[#FF6BAE] underline-offset-4 hover:text-[#B38728]"
                >
                  Lihat Estimasi Harga →
                </Link>
              </div>
            </TiltCard3D>
          </div>
        </div>
      </section>

      {/* =================================================================
          CHAPTER 4: HAIR COLORING · PRISMATIC SHINE (58% - 78%)
         ================================================================= */}
      <section
        id="coloring"
        className="relative z-10 min-h-screen flex items-center px-6 py-24"
      >
        <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6">
            <TiltCard3D className="p-8 md:p-11">
              <div className="inline-flex items-center gap-2 text-xs font-sans font-bold tracking-[0.22em] uppercase text-[#C85A8B] mb-4">
                <span className="h-[2px] w-7 bg-gradient-to-r from-[#FF6BAE] via-[#FFFFFF] to-[#D4AF37]" />
                Chapter 04 · Prismatic Dimension
              </div>
              <h2 className="text-3xl md:text-5xl font-serif font-bold text-[#14070D] mb-4 leading-tight">
                {svc3.title}
              </h2>
              <p className="text-base md:text-lg text-[#2F2F2F]/85 font-sans leading-relaxed mb-6">
                {svc3.desc}
              </p>
              <div className="flex flex-wrap gap-2 mb-8">
                {["Full Color", "Peekaboo", "Highlight", "Ombre", "Bleaching"].map((tag) => (
                  <span
                    key={tag}
                    className="px-3.5 py-1.5 rounded-full text-xs font-sans font-semibold bg-white/90 border border-[#D4AF37]/50 text-[#14070D]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <MagneticButton strength={7}>
                  <Link href="/gallery">
                    <Button variant="pink-metallic" size="md">
                      Lihat Galeri Hasil Karya <ArrowRight size={16} />
                    </Button>
                  </Link>
                </MagneticButton>
                <Link
                  href="/booking?service=Ombre"
                  className="text-sm font-sans font-semibold text-[#14070D] underline decoration-[#D4AF37] underline-offset-4 hover:text-[#C85A8B]"
                >
                  Konsultasi &amp; Booking →
                </Link>
              </div>
            </TiltCard3D>
          </div>
          <div className="hidden lg:block lg:col-span-6" />
        </div>
      </section>

      {/* =================================================================
          CHAPTER 5: SIGNATURE SUMMARY & BOOKING PORTAL FINALE (78% - 100%)
         ================================================================= */}
      <section
        id="portal"
        className="relative z-10 min-h-screen flex flex-col justify-center px-6 py-28"
      >
        <div className="max-w-7xl mx-auto w-full space-y-14">
          <div className="text-center max-w-2xl mx-auto">
            <span className="inline-block text-xs font-sans font-bold tracking-[0.25em] uppercase text-[#B38728] mb-3">
              Chapter 05 · Shiny Salon Experience
            </span>
            <h2 className="text-4xl md:text-6xl font-serif font-bold text-[#14070D] mb-4">
              {content.home_services_title || "Our Signature Services"}
            </h2>
            <p className="text-base md:text-lg text-[#2F2F2F]/80 font-sans">
              {content.home_services_subtitle ||
                "Perawatan rambut mewah dengan sentuhan profesional untuk kilau alami terbaik Anda."}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {homeServices.map((service, i) => (
              <TiltCard3D key={i} className="p-8 h-full">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF85B8] to-[#D4AF37] text-white font-serif font-bold text-lg mb-5 shadow-md">
                  0{i + 1}
                </span>
                <h3 className="text-2xl font-serif font-bold text-[#14070D] mb-3">
                  {service.title}
                </h3>
                <p className="text-sm md:text-base text-[#2F2F2F]/80 font-sans leading-relaxed mb-6">
                  {service.desc}
                </p>
                <Link
                  href="/services"
                  className="inline-flex items-center gap-1.5 text-sm font-sans font-bold text-[#B38728] hover:text-[#FF6BAE] transition-colors"
                >
                  Eksplorasi Layanan <ArrowRight size={15} />
                </Link>
              </TiltCard3D>
            ))}
          </div>

          {/* Finale Booking Portal CTA */}
          <TiltCard3D
            maxTilt={4}
            className="p-8 md:p-14 bg-gradient-to-r from-[#FFFFFF]/90 via-[#FFF0F7]/90 to-[#FFF5DC]/90 border-2 border-white text-center"
          >
            <div className="mx-auto w-20 h-20 relative mb-4">
              <Image src="/logo.png" alt="Shiny Salon" fill className="object-contain" />
            </div>
            <h3 className="text-3xl md:text-5xl font-serif font-bold text-[#14070D] mb-4">
              Siap Tampil Lebih Berkilau?
            </h3>
            <p className="text-base md:text-lg text-[#2F2F2F]/80 font-sans max-w-2xl mx-auto mb-8">
              Pilih beberapa layanan sekaligus, cek slot kosong secara real-time, dan konfirmasi langsung ke WhatsApp Shiny Salon.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 mb-8">
              <MagneticButton>
                <Link href="/booking">
                  <Button
                    size="lg"
                    variant="pink-metallic"
                    className="px-10 shadow-[0_14px_35px_rgba(255,107,174,0.35)]"
                  >
                    Reservasi Sekarang <ArrowRight size={18} />
                  </Button>
                </Link>
              </MagneticButton>
              <MagneticButton strength={6}>
                <Link href="/appointment">
                  <Button
                    size="lg"
                    variant="primary"
                    className="px-8"
                  >
                    <CalendarDays size={18} /> Cek Jadwal Real-Time
                  </Button>
                </Link>
              </MagneticButton>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 text-xs md:text-sm font-sans text-[#2F2F2F]/80 pt-6 border-t border-[#D4AF37]/25">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Clock size={15} className="text-[#D4AF37]" />
                Kamis, Sabtu &amp; Tanggal Merah Libur · Minggu 13:00–19:00
              </span>
              <a
                href={`https://wa.me/${whatsappNum}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-[#14070D] hover:text-[#25D366] transition-colors"
              >
                <MessageCircle size={15} className="text-[#25D366]" />
                {content.contact_whatsapp || "0858-1146-7467"}
              </a>
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-[#14070D] hover:text-[#E1306C] transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="currentColor" className="text-[#E1306C]">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                </svg>
                @shiny.salonciteureup
              </a>
            </div>
          </TiltCard3D>
        </div>
      </section>

      <FloatingBooking />
    </main>
  );
}
