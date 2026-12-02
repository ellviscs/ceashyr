import React from "react";

interface SurfaceCardProps {
  as?: "div" | "section" | "aside";
  highlight?: boolean;
  className?: string;
  ariaLabel?: string;
  children: React.ReactNode;
}

/**
 * Kontainer kartu buku kas standar Ceashyr adaptif mode Terang (Warm Paper) & Gelap (Warm Graphite).
 */
export function SurfaceCard({
  as = "div",
  highlight = false,
  className = "",
  ariaLabel,
  children,
}: SurfaceCardProps) {
  const Component = as;
  const borderClass = highlight
    ? "border-ceashyr-orange"
    : "border-ceashyr-border";

  return (
    <Component
      aria-label={ariaLabel}
      className={`rounded-xl bg-ceashyr-cream border ${borderClass} shadow-ceashyr-card ${className}`.trim()}
    >
      {children}
    </Component>
  );
}
