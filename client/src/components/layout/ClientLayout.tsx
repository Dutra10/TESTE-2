import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { Calendar, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import logoUrl from "@assets/generated_images/minimalist_barberpro_logo_symbol.png";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const logout = useStore((state) => state.logout);
  const currentUser = useStore((state) => state.currentUser);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link href="/client/dashboard" className="flex items-center gap-2 font-heading text-xl font-bold tracking-tight text-primary">
             <img src={logoUrl} className="h-8 w-8 object-contain invert" alt="Logo" />
             BarberPRO
          </Link>
          
          <nav className="flex items-center gap-4">
            {currentUser ? (
              <>
                <Link href="/client/appointments">
                  <Button variant="ghost" size="sm" className={cn("gap-2", location === "/client/appointments" && "text-primary")}>
                    <Calendar className="h-4 w-4" />
                    Meus Agendamentos
                  </Button>
                </Link>
                <div className="flex items-center gap-2 border-l pl-4">
                  <span className="hidden text-sm font-medium text-muted-foreground md:inline-block">
                    {currentUser.name}
                  </span>
                  <Button variant="ghost" size="icon" onClick={() => logout()} title="Sair">
                    <LogOut className="h-4 w-4" />
                  </Button>
                </div>
              </>
            ) : (
              <Link href="/auth">
                <Button variant="default" size="sm">Entrar</Button>
              </Link>
            )}
          </nav>
        </div>
      </header>
      
      <main className="flex-1 p-4 md:py-8">
        <div className="container mx-auto max-w-4xl animate-in fade-in slide-in-from-bottom-4 duration-700">
          {children}
        </div>
      </main>
    </div>
  );
}
