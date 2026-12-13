"use client";

import React, { useState } from "react";
import { AdminSidebar } from "./AdminSidebar";
import { Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function AdminLayoutClient({ 
  children, 
  userEmail 
}: { 
  children: React.ReactNode; 
  userEmail: string;
}) {
  const [isSidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F9F5F0] flex">
      {/* Mobile Top Bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-[#1C1C1E] z-40 flex items-center px-4 shadow-md justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-[#D4AF37] to-[#a87c1f] rounded-lg flex items-center justify-center shrink-0">
            <span className="text-white font-serif font-bold text-xs">S</span>
          </div>
          <p className="text-white font-serif font-bold text-sm tracking-wide">SHINY SALON</p>
        </div>
        <button 
          onClick={() => setSidebarOpen(true)}
          className="text-white p-2"
        >
          <Menu size={24} />
        </button>
      </div>

      {/* Overlay for mobile */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar - controlled by state on mobile, always visible on desktop */}
      <div className={`fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-in-out md:translate-x-0 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <AdminSidebar userEmail={userEmail} onNavigate={() => setSidebarOpen(false)} />
      </div>

      {/* Main Content */}
      <main className="flex-1 min-w-0 md:ml-64 pt-16 md:pt-0 min-h-screen">
        <div className="p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
