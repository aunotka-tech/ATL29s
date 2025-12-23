"use client";

import Link from "next/link";
import { MessageSquare, LogOut, Truck } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { UserNav } from "@/components/user-nav";
import { ProtectRoute, useAuth } from "@/hooks/use-auth.tsx";
import { cn } from "@/lib/utils";
import { AppProvider } from "@/context/app-context";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { LayoutDashboard } from "lucide-react";

const navItems = [
    { href: "/driver/dashboard", label: "Мои рейсы" },
    { href: "/messenger", label: "Мессенджер" },
];


export default function DriverLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <ProtectRoute role="водитель">
      <AppProvider>
        <div className="flex min-h-screen w-full flex-col">
           <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 lg:h-[60px] lg:px-6">
              <Sheet>
                  <SheetTrigger asChild>
                      <Button
                      variant="outline"
                      size="icon"
                      className="shrink-0 md:hidden"
                      >
                      <LayoutDashboard className="h-5 w-5" />
                      <span className="sr-only">Toggle navigation menu</span>
                      </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="flex flex-col">
                      <nav className="grid gap-2 text-lg font-medium">
                        <Link
                            href="#"
                            className="flex items-center gap-2 text-lg font-semibold mb-4"
                        >
                            <Truck className="h-6 w-6 text-primary" />
                            <span className="">atldrivers25</span>
                        </Link>
                        {navItems.map(item => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                "mx-[-0.65rem] flex items-center gap-4 rounded-xl px-3 py-2 text-muted-foreground hover:text-foreground",
                                pathname.startsWith(item.href) && "bg-muted text-foreground"
                                )}
                            >
                                {item.label}
                            </Link>
                        ))}
                      </nav>
                      <div className="mt-auto">
                         <Button variant="ghost" className="w-full justify-start" onClick={handleLogout}>
                              <LogOut className="mr-2 h-4 w-4" />
                              Выйти
                          </Button>
                      </div>
                  </SheetContent>
              </Sheet>

            <nav className="hidden flex-col gap-6 text-lg font-medium md:flex md:flex-row md:items-center md:gap-5 md:text-sm lg:gap-6">
              <Link href="#" className="flex items-center gap-2 text-lg font-semibold md:text-base">
                 <Truck className="h-6 w-6 text-primary" />
                 <span className="sr-only">atldrivers25</span>
              </Link>
              {navItems.map(item => (
                 <Link
                    key={item.href}
                    href={item.href}
                    className={cn("transition-colors hover:text-foreground", pathname.startsWith(item.href) ? "text-foreground" : "text-muted-foreground" )}
                >
                    {item.label}
                </Link>
              ))}
            </nav>

            <div className="ml-auto flex items-center gap-4">
              <UserNav />
            </div>
          </header>
          <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
              {children}
          </main>
        </div>
      </AppProvider>
    </ProtectRoute>
  );
}
