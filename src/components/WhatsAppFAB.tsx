"use client";

import React from "react";
import { usePathname } from "next/navigation";

export default function WhatsAppFAB() {
  // The Glass ERP page sends enquiries to its own number.
  const number =
    usePathname() === "/solutions/toughened-glass-erp"
      ? "917708814551"
      : "918220907614";

  return (
    <a
      href={`https://wa.me/${number}`}
      target="_blank"
      rel="noopener noreferrer"
      className="relative flex items-center justify-center cursor-pointer select-none transition-all duration-300 hover:scale-110 active:scale-95 group"
      aria-label="Chat on WhatsApp"
      title="Chat on WhatsApp"
    >
      <img
        src="/whatsapp-icon.png"
        alt="WhatsApp"
        width={38}
        height={38}
        className="drop-shadow-lg transform transition-all duration-300 group-hover:rotate-[8deg] group-hover:scale-105"
      />
    </a>
  );
}
