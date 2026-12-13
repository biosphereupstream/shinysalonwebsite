"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, User, ChevronDown, CalendarDays, LogOut } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { signOut } from "@/app/actions/auth";
import { useRouter, usePathname } from "next/navigation";

const links = [
  { name: "Home", href: "/" },
  { name: "About", href: "/about" },
  { name: "Services", href: "/services" },
  { name: "Appointment", href: "/appointment" },
  { name: "Gallery", href: "/gallery" },
  { name: "Contact", href: "/contact" },
];

export const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [contactInfo, setContactInfo] = useState({ whatsapp: "085811467467", instagram: "https://www.instagram.com/shiny.salonciteureup?igsh=ZmlnMGcwY3d2NXk3" });
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  // Re-check Neon Auth user & contact info on every route change
  useEffect(() => {
    authClient
      .getSession()
      .then((res) => {
        if (res?.data?.user) {
          setUser(res.data.user);
        } else {
          setUser(null);
        }
      })
      .catch(() => setUser(null));

    fetch("/api/v1/content?section=Contact")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: any[]) => {
        if (Array.isArray(data) && data.length > 0) {
          const info = {
            whatsapp: "085811467467",
            instagram: "https://www.instagram.com/shiny.salonciteureup?igsh=ZmlnMGcwY3d2NXk3",
          };
          data.forEach((item) => {
            if (item.id === "contact_whatsapp") info.whatsapp = item.value;
            if (item.id === "contact_instagram") info.instagram = item.value;
          });
          setContactInfo(info);
        }
      })
      .catch(() => {});
  }, [pathname]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await authClient.signOut().catch(() => {});
    await signOut().catch(() => {});
    setUser(null);
    setDropdownOpen(false);
    router.refresh();
    router.push("/");
  };

  const displayName: string = user?.name || user?.profile?.name || user?.email?.split("@")[0] || "User";
  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <header className="fixed top-0 w-full z-40 bg-background/80 backdrop-blur-md border-b border-peach-base flex flex-col">
      <div className="bg-charcoal text-white text-xs text-center py-1.5 w-full flex items-center justify-center font-sans tracking-wider gap-1.5">
         <span>SHINY SALON |</span>
         <a href={`https://wa.me/${contactInfo.whatsapp.replace(/\D/g, '').replace(/^0/, '62')}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:opacity-80 transition-opacity text-white">
           <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-[#25D366]">
             <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.095 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/>
           </svg>
           {contactInfo.whatsapp}
         </a>
         <span className="opacity-50">|</span>
         <a href={contactInfo.instagram} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:opacity-80 transition-opacity text-white">
           <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-[#E1306C]">
             <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/>
           </svg>
           Instagram
         </a>
      </div>
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between w-full">
        <Link href="/" className="flex items-center gap-3 font-serif text-xl md:text-2xl tracking-widest text-gold-gradient font-bold">
          <Image src="/logo.png" alt="Shiny Salon Logo" width={80} height={80} className="object-contain drop-shadow-md w-16 h-16 md:w-20 md:h-20" />
          SHINY SALON
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex gap-8 items-center">
          {links.map((link) => (
            <Link key={link.name} href={link.href} className="relative group text-charcoal hover:text-gold-metallic transition-colors">
              <span className="font-sans font-medium">{link.name}</span>
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gold-gradient transition-all duration-300 group-hover:w-full" />
            </Link>
          ))}

          <div className="border-l pl-8 border-gray-200 flex items-center">
            {user ? (
              <div className="relative" ref={dropdownRef}>
                {/* Avatar Button */}
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-2 group"
                >
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-gold-metallic to-peach-deep flex items-center justify-center text-white text-sm font-bold shadow-md group-hover:shadow-lg transition-shadow">
                    {initials}
                  </div>
                  <span className="text-sm font-medium text-charcoal max-w-[120px] truncate">
                    {displayName}
                  </span>
                  <ChevronDown size={14} className={`text-gray-400 transition-transform duration-200 ${dropdownOpen ? "rotate-180" : ""}`} />
                </button>

                {/* Dropdown */}
                <AnimatePresence>
                  {dropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-3 w-52 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50"
                    >
                      {/* User Info */}
                      <div className="px-4 py-3 border-b border-gray-100 bg-gradient-to-r from-peach-base/40 to-background/40">
                        <p className="text-xs text-gray-500">Masuk sebagai</p>
                        <p className="text-sm font-semibold text-charcoal truncate">{displayName}</p>
                        <p className="text-xs text-gray-400 truncate">{user?.email}</p>
                      </div>

                      {/* Menu Items */}
                      <div className="py-1">
                        <Link
                          href="/my-bookings"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-charcoal hover:bg-peach-base/30 transition-colors"
                        >
                          <CalendarDays size={15} className="text-gold-metallic" />
                          Booking Saya
                        </Link>
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
                        >
                          <LogOut size={15} />
                          Keluar
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <Link href="/login" className="text-sm font-medium hover:text-gold-metallic transition-colors">
                  Log In
                </Link>
                <Link href="/register" className="text-sm font-medium bg-charcoal text-white px-4 py-2 rounded-full hover:bg-gold-metallic transition-colors">
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </nav>

        {/* Mobile Nav Toggle */}
        <button className="md:hidden text-charcoal" onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? <X size={28} /> : <Menu size={28} />}
        </button>
      </div>

      {/* Mobile Nav Menu */}
      <motion.div
        initial={false}
        animate={isOpen ? "open" : "closed"}
        variants={{
          open: { opacity: 1, height: "auto" },
          closed: { opacity: 0, height: 0 },
        }}
        className="md:hidden overflow-hidden bg-background"
      >
        <div className="flex flex-col px-6 py-4 gap-4 border-b border-peach-base">
          {links.map((link) => (
            <Link
              key={link.name}
              href={link.href}
              className="text-lg font-sans text-charcoal hover:text-gold-metallic"
              onClick={() => setIsOpen(false)}
            >
              {link.name}
            </Link>
          ))}

          <div className="h-px bg-gray-200 my-2" />

          {user ? (
            <>
              {/* Mobile user info */}
              <div className="flex items-center gap-3 py-1">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gold-metallic to-peach-deep flex items-center justify-center text-white text-sm font-bold shadow-md">
                  {initials}
                </div>
                <div>
                  <p className="text-sm font-semibold text-charcoal">{displayName}</p>
                  <p className="text-xs text-gray-400">{user?.email}</p>
                </div>
              </div>
              <Link href="/my-bookings" onClick={() => setIsOpen(false)} className="flex items-center gap-2 text-lg font-sans text-charcoal hover:text-gold-metallic">
                <CalendarDays size={18} className="text-gold-metallic" />
                Booking Saya
              </Link>
              <button
                onClick={() => { handleLogout(); setIsOpen(false); }}
                className="flex items-center gap-2 text-left text-lg font-sans text-red-500 hover:text-red-600"
              >
                <LogOut size={18} />
                Keluar
              </button>
            </>
          ) : (
            <>
              <Link href="/login" onClick={() => setIsOpen(false)} className="text-lg font-sans text-charcoal hover:text-gold-metallic">
                Log In
              </Link>
              <Link href="/register" onClick={() => setIsOpen(false)} className="text-lg font-sans text-gold-metallic">
                Sign Up
              </Link>
            </>
          )}
        </div>
      </motion.div>
    </header>
  );
};
