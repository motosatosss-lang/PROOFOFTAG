"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronUp } from "lucide-react";

interface CategoryCardProps {
  title: string;
  icon: React.ReactNode;
  count: number;
  color: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

export default function CategoryCard({
  title,
  icon,
  count,
  color,
  children,
  defaultOpen = false,
}: CategoryCardProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-lg border bg-black/40 backdrop-blur-sm overflow-hidden"
      style={{ borderColor: `${color}30` }}
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg" style={{ backgroundColor: `${color}15`, color }}>
            {icon}
          </div>
          <div className="text-left">
            <h3 className="font-mono font-bold text-gray-200">{title}</h3>
            <p className="text-xs font-mono" style={{ color }}>
              {count} {count === 1 ? "result" : "results"} found
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span
            className="px-2 py-0.5 rounded text-xs font-mono font-bold"
            style={{ backgroundColor: `${color}20`, color }}
          >
            {count}
          </span>
          {isOpen ? (
            <ChevronUp className="w-5 h-5 text-gray-500" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-500" />
          )}
        </div>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 border-t" style={{ borderColor: `${color}15` }}>
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
