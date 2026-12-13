"use client";

import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface MagneticButtonProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export function MagneticButton({
  children,
  className,
  strength = 10,
  onClick,
}: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [hovered, setHovered] = useState(false);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    setPos({ x: relX * strength * 2, y: relY * strength * 2 });
  };

  const handleLeave = () => {
    setPos({ x: 0, y: 0 });
    setHovered(false);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={handleLeave}
      onClick={onClick}
      animate={{ x: pos.x, y: pos.y }}
      transition={{ type: "spring", stiffness: 260, damping: 18, mass: 0.4 }}
      className={cn("relative inline-flex items-center justify-center group", className)}
      data-magnetic="true"
    >
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute -inset-1 rounded-full opacity-0 blur-md transition-opacity duration-300",
          "bg-gradient-to-r from-[#FF85B8]/60 via-[#FFE6A3]/80 to-[#D4AF37]/60",
          hovered && "opacity-75"
        )}
      />
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}
