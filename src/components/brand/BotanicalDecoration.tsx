import React from "react";

interface BotanicalProps {
  position?: "top-right" | "top-left" | "bottom-right" | "bottom-left";
  className?: string;
  opacity?: string;
}

export const BotanicalCorner: React.FC<BotanicalProps> = ({
  position = "top-right",
  className = "",
  opacity = "opacity-[0.07]",
}) => {
  const getTransforms = () => {
    switch (position) {
      case "top-left":
        return "top-0 left-0 scale-x-[-1]";
      case "bottom-left":
        return "bottom-0 left-0 scale-[-1]";
      case "bottom-right":
        return "bottom-0 right-0 scale-y-[-1]";
      default:
        return "top-0 right-0";
    }
  };

  return (
    <div
      className={`pointer-events-none absolute ${getTransforms()} ${opacity} ${className} z-0 overflow-hidden`}
      aria-hidden="true"
    >
      <svg
        width="140"
        height="140"
        viewBox="0 0 140 140"
        fill="none"
        stroke="#123326"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Subtle Indian Paisley and Botanical Leaf Flourish */}
        <path d="M140 0C110 15 85 45 75 75C65 105 50 120 0 140" />
        <path d="M140 25C118 35 100 58 92 82C84 104 68 122 25 140" />
        <circle cx="85" cy="55" r="4" fill="#E6A52B" fillOpacity="0.6" stroke="none" />
        <path d="M100 40C108 30 120 28 125 35C125 45 110 50 100 40Z" fill="#1D4937" fillOpacity="0.3" />
        <path d="M60 85C50 92 48 105 55 110C65 110 70 95 60 85Z" fill="#1D4937" fillOpacity="0.3" />
        <circle cx="120" cy="20" r="2" fill="#D85A2A" fillOpacity="0.8" stroke="none" />
        <circle cx="20" cy="120" r="2" fill="#D85A2A" fillOpacity="0.8" stroke="none" />
      </svg>
    </div>
  );
};
