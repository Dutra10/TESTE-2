import { Link } from "wouter";
import logoUrl from "@assets/logo_agendei.png";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-center px-4">
          <Link href="/" className="flex items-center">
            <img src={logoUrl} className="h-10 w-auto object-contain hover:opacity-90 transition-opacity" alt="Agendei" />
          </Link>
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
