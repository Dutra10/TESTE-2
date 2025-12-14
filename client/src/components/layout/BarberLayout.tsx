import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { 
  LayoutDashboard, 
  CalendarDays, 
  Scissors, 
  Wallet, 
  Settings, 
  LogOut, 
  Menu,
  Users
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";
import logoUrl from "@assets/logo_agendei.png";

export default function BarberLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const logout = useStore((state) => state.logout);
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setLocation("/auth");
  };

  const navItems = [
    { label: "Dashboard", icon: LayoutDashboard, href: "/barber/dashboard" },
    { label: "Agenda", icon: CalendarDays, href: "/barber/agenda" },
    { label: "Serviços", icon: Scissors, href: "/barber/services" },
    { label: "Colaboradores", icon: Users, href: "/barber/collaborators" },
    { label: "Despesas", icon: Wallet, href: "/barber/expenses" },
    { label: "Configurações", icon: Settings, href: "/barber/settings" },
  ];

  const NavContent = () => (
    <div className="flex h-full flex-col gap-4">
      <div className="flex h-20 items-center border-b px-6 justify-center bg-black/20">
        <Link href="/barber/dashboard" className="flex items-center justify-center w-full">
          <img src={logoUrl} className="h-12 w-auto object-contain hover:scale-105 transition-transform" alt="Agendei" />
        </Link>
      </div>
      <div className="flex-1 px-4 py-4">
        <nav className="grid gap-2">
          {navItems.map((item, index) => (
            <Link 
              key={index} 
              href={item.href}
              onClick={() => setOpen(false)}
            >
              <div className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                location === item.href ? "bg-primary/10 text-primary font-bold" : "text-muted-foreground"
              )}>
                <item.icon className="h-4 w-4" />
                {item.label}
              </div>
            </Link>
          ))}
        </nav>
      </div>
      <div className="border-t p-4">
        <Button 
          variant="ghost" 
          className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" />
          Sair
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background md:grid md:grid-cols-[240px_1fr]">
      {/* Desktop Sidebar */}
      <div className="hidden border-r bg-card md:block">
        <NavContent />
      </div>

      {/* Mobile Header */}
      <div className="flex flex-col">
        <header className="flex h-16 items-center gap-4 border-b bg-background px-6 md:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="md:hidden">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle Menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <NavContent />
            </SheetContent>
          </Sheet>
          <div className="flex-1 flex justify-center">
            <img src={logoUrl} className="h-8 w-auto object-contain" alt="Agendei" />
          </div>
        </header>
        
        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="mx-auto max-w-6xl animate-in fade-in duration-500">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
