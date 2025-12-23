"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { User } from "@/lib/types";

export default function Home() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userItem = localStorage.getItem("user");
    if (userItem) {
      try {
        const user: User = JSON.parse(userItem);
        if (user.role === "администратор" || user.role === "оператор") {
          router.replace("/admin/dashboard");
        } else {
          router.replace("/driver/dashboard");
        }
      } catch (error) {
        console.error("Failed to parse user from localStorage", error);
        localStorage.removeItem("user");
        router.replace("/login");
      }
    } else {
      router.replace("/login");
    }
  }, [router]);

  return (
    <div className="flex h-screen w-full flex-col items-center justify-center gap-4 bg-background">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
      <p className="text-muted-foreground">Загрузка...</p>
    </div>
  );
}
