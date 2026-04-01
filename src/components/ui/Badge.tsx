import clsx from "clsx";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "danger" | "accent" | "muted";
  className?: string;
}

export default function Badge({
  children,
  variant = "default",
  className,
}: BadgeProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center px-2 py-0.5 rounded-sm text-xs font-mono uppercase tracking-wide",
        {
          "bg-[#1c1c1c] text-[#555] border border-[#222]": variant === "default",
          "bg-[#0f2a15] text-[#4ade80] border border-[#1a4025]": variant === "success",
          "bg-[#2a1f0a] text-[#fbbf24] border border-[#3a2c10]": variant === "warning",
          "bg-[#2a0f0f] text-[#f87171] border border-[#3a1515]": variant === "danger",
          "bg-[#c6ff4e]/10 text-[#c6ff4e] border border-[#c6ff4e]/20": variant === "accent",
          "bg-[#141414] text-[#444] border border-[#1c1c1c]": variant === "muted",
        },
        className
      )}
    >
      {children}
    </span>
  );
}
