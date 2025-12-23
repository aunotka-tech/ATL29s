"use client";

import Link from "next/link";
import {
  Users,
  LayoutDashboard,
  LogOut,
  Truck,
  MessageSquare
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ProtectRoute, useAuth } from "@/hooks/use-auth.tsx";
import { UserNav } from "@/components/user-nav";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { AppProvider } from "@/context/app-context";

const navItems = [
  { href: "/admin/dashboard", icon: LayoutDashboard, label: "Панель управления", roles: ['администратор', 'оператор'] },
  { href: "/messenger", icon: MessageSquare, label: "Мессенджер", roles: ['администратор', 'оператор', 'водитель'] },
  { href: "/admin/drivers", icon: Users, label: "Пользователи", roles: ['администратор'] },
  { href: "/driver/dashboard", icon: LayoutDashboard, label: "Мои рейсы", roles: ['водитель'] },
];

export default function MessengerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const getHomeLink = () => {
    if (user?.role === 'водитель') return '/driver/dashboard';
    return '/admin/dashboard';
  }

  const availableNavItems = navItems.filter(item => user && item.roles.includes(user.role));

  return (
    <ProtectRoute role={["администратор", "оператор", "водитель"]}>
      <AppProvider>
        <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
          <div className="hidden border-r bg-muted/40 md:block">
            <div className="flex h-full max-h-screen flex-col gap-2">
              <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
                <Link href={getHomeLink()} className="flex items-center gap-2 font-semibold">
                  <Truck className="h-6 w-6 text-primary" />
                  <span className="">atldrivers25</span>
                </Link>
              </div>
              <div className="flex-1">
                <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
                  {availableNavItems.map(item => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary",
                          pathname.startsWith(item.href) && "bg-muted text-primary"
                        )}
                      >
                        <item.icon className="h-4 w-4" />
                        {item.label}
                      </Link>
                  ))}
                </nav>
              </div>
              <div className="mt-auto p-4">
                <Button variant="ghost" className="w-full justify-start" onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Выйти
                </Button>
              </div>
            </div>
          </div>
          <div className="flex flex-col">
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
                            href={getHomeLink()}
                            className="flex items-center gap-2 text-lg font-semibold mb-4"
                        >
                            <Truck className="h-6 w-6 text-primary" />
                            <span className="">atldrivers25</span>
                        </Link>
                        {availableNavItems.map(item => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                "mx-[-0.65rem] flex items-center gap-4 rounded-xl px-3 py-2 text-muted-foreground hover:text-foreground",
                                pathname.startsWith(item.href) && "bg-muted text-foreground"
                                )}
                            >
                                <item.icon className="h-5 w-5" />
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
              <div className="w-full flex-1">
                {/* Search can be added here */}
              </div>
              <UserNav />
            </header>
            <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
                {children}
            </main>
          </div>
        </div>
      </AppProvider>
    </ProtectRoute>
  );
}