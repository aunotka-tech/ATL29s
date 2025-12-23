import { Truck } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Truck className="h-7 w-7 text-primary" />
      <span className="text-xl font-bold tracking-tight text-foreground">
        atldrivers25
      </span>
    </div>
  );
}
