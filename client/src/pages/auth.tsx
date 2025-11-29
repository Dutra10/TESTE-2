import { useState } from "react";
import { useLocation } from "wouter";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Scissors, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import heroBg from "@assets/generated_images/dark_moody_barbershop_interior_background.png";
import logoUrl from "@assets/logo_agendei.png";

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const { loginAsBarber, loginAsClient } = useStore();
  const { toast } = useToast();
  
  const [barberEmail, setBarberEmail] = useState("barbeiro@exemplo.com");
  const [barberPassword, setBarberPassword] = useState("123456");
  const [clientEmail, setClientEmail] = useState("cliente@exemplo.com");
  const [clientPassword, setClientPassword] = useState("123456");

  const handleBarberLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barberEmail || !barberPassword) return;
    loginAsBarber(barberEmail);
    toast({
      title: "Bem-vindo, Barbeiro!",
      description: "Acesso ao painel administrativo concedido.",
    });
    setLocation("/barber/dashboard");
  };

  const handleClientLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientEmail || !clientPassword) return;
    loginAsClient(clientEmail);
    toast({
      title: "Bem-vindo!",
      description: "Você pode agendar seu corte agora.",
    });
    setLocation("/barbearia/royal-cuts/agendar");
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img 
          src={heroBg} 
          alt="Barbershop Background" 
          className="h-full w-full object-cover opacity-40 blur-sm grayscale-[30%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent" />
      </div>

      <div className="z-10 w-full max-w-md px-4 animate-in zoom-in-95 duration-500">
        <div className="mb-8 flex flex-col items-center text-center">
          <img 
            src={logoUrl} 
            className="h-32 w-auto object-contain mb-4 drop-shadow-2xl" 
            alt="Agendei Logo" 
          />
          <p className="text-muted-foreground text-lg font-medium">Sistema de gestão premium para barbearias</p>
        </div>

        <Tabs defaultValue="barber" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6 bg-black/40 border border-white/10 p-1">
            <TabsTrigger value="barber" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-heading tracking-wider uppercase">
              <Scissors className="mr-2 h-4 w-4" />
              Sou Barbeiro
            </TabsTrigger>
            <TabsTrigger value="client" className="data-[state=active]:bg-white data-[state=active]:text-black font-heading tracking-wider uppercase">
              <User className="mr-2 h-4 w-4" />
              Sou Cliente
            </TabsTrigger>
          </TabsList>

          <TabsContent value="barber">
            <Card className="border-white/10 bg-black/60 backdrop-blur-xl shadow-2xl">
              <CardHeader>
                <CardTitle className="text-xl text-white">Painel do Barbeiro</CardTitle>
                <CardDescription>Gerencie sua barbearia, agenda e finanças.</CardDescription>
              </CardHeader>
              <form onSubmit={handleBarberLogin}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="barber-email" className="text-white/80">Email</Label>
                    <Input 
                      id="barber-email" 
                      type="email" 
                      placeholder="barbeiro@exemplo.com" 
                      value={barberEmail}
                      onChange={(e) => setBarberEmail(e.target.value)}
                      className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="barber-pass" className="text-white/80">Senha</Label>
                    <Input 
                      id="barber-pass" 
                      type="password" 
                      placeholder="••••••••" 
                      value={barberPassword}
                      onChange={(e) => setBarberPassword(e.target.value)}
                      className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-primary"
                    />
                  </div>
                </CardContent>
                <CardFooter className="flex flex-col gap-4">
                  <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold uppercase tracking-wide">
                    Acessar Painel
                  </Button>
                  <p className="text-xs text-white/60 text-center">
                    Não tem conta ainda?{" "}
                    <span className="text-primary font-semibold cursor-pointer hover:underline">
                      Crie agora e ganhe 7 dias de teste grátis
                    </span>
                  </p>
                </CardFooter>
              </form>
            </Card>
          </TabsContent>

          <TabsContent value="client">
            <Card className="border-white/10 bg-black/60 backdrop-blur-xl shadow-2xl">
              <CardHeader>
                <CardTitle className="text-xl text-white">Área do Cliente</CardTitle>
                <CardDescription>Agende seu horário de forma rápida e fácil.</CardDescription>
              </CardHeader>
              <form onSubmit={handleClientLogin}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="client-email" className="text-white/80">Email</Label>
                    <Input 
                      id="client-email" 
                      type="email" 
                      placeholder="cliente@exemplo.com" 
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      className="bg-white/5 border-white/10 text-white placeholder:text-white/30"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="client-pass" className="text-white/80">Senha</Label>
                    <Input 
                      id="client-pass" 
                      type="password" 
                      placeholder="••••••••" 
                      value={clientPassword}
                      onChange={(e) => setClientPassword(e.target.value)}
                      className="bg-white/5 border-white/10 text-white placeholder:text-white/30"
                    />
                  </div>
                </CardContent>
                <CardFooter className="flex flex-col gap-4">
                  <Button type="submit" variant="secondary" className="w-full font-bold uppercase tracking-wide">
                    Entrar como Cliente
                  </Button>
                  <p className="text-xs text-white/60 text-center">
                    Não tem conta ainda?{" "}
                    <span className="text-blue-400 font-semibold cursor-pointer hover:underline">
                      Crie uma conta agora
                    </span>
                  </p>
                </CardFooter>
              </form>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
