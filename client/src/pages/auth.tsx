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
  
  const [barberEmail, setBarberEmail] = useState("");
  const [barberPassword, setBarberPassword] = useState("");
  const [barberName, setBarberName] = useState("");
  const [barberShopName, setBarberShopName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientPassword, setClientPassword] = useState("");
  const [clientName, setClientName] = useState("");
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [isCreatingClient, setIsCreatingClient] = useState(false);

  const handleBarberSignup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barberEmail || !barberPassword || !barberName || !barberShopName) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos.",
        variant: "destructive"
      });
      return;
    }
    loginAsBarber(barberEmail);
    toast({
      title: "Conta criada com sucesso!",
      description: "Bem-vindo ao Agendei, seu período de teste de 7 dias começou!",
    });
    setLocation("/barber/dashboard");
  };

  const handleClientSignup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientEmail || !clientPassword || !clientName) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos.",
        variant: "destructive"
      });
      return;
    }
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
                <CardTitle className="text-xl text-white">Criar Conta - Barbeiro</CardTitle>
                <CardDescription className="flex items-center gap-2">
                  <span className="inline-block bg-primary/20 text-primary px-2 py-1 rounded text-xs font-bold">TESTE GRÁTIS 7 DIAS</span>
                  Sem cartão necessário
                </CardDescription>
              </CardHeader>
              <form onSubmit={handleBarberSignup}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="barber-name" className="text-white/80">Seu Nome</Label>
                    <Input 
                      id="barber-name" 
                      type="text" 
                      placeholder="João Silva" 
                      value={barberName}
                      onChange={(e) => setBarberName(e.target.value)}
                      className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="shop-name" className="text-white/80">Nome da Barbearia</Label>
                    <Input 
                      id="shop-name" 
                      type="text" 
                      placeholder="Royal Cuts Barbershop" 
                      value={barberShopName}
                      onChange={(e) => setBarberShopName(e.target.value)}
                      className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="barber-email" className="text-white/80">Email</Label>
                    <Input 
                      id="barber-email" 
                      type="email" 
                      placeholder="seu@email.com" 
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
                <CardFooter>
                  <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold uppercase tracking-wide">
                    Criar Conta e Começar Teste
                  </Button>
                </CardFooter>
              </form>
            </Card>
          </TabsContent>

          <TabsContent value="client">
            <Card className="border-white/10 bg-black/60 backdrop-blur-xl shadow-2xl">
              <CardHeader>
                <CardTitle className="text-xl text-white">Criar Conta - Cliente</CardTitle>
                <CardDescription>Agende seu horário de forma rápida e fácil.</CardDescription>
              </CardHeader>
              <form onSubmit={handleClientSignup}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="client-name" className="text-white/80">Seu Nome</Label>
                    <Input 
                      id="client-name" 
                      type="text" 
                      placeholder="Pedro Santos" 
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="bg-white/5 border-white/10 text-white placeholder:text-white/30"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="client-email" className="text-white/80">Email</Label>
                    <Input 
                      id="client-email" 
                      type="email" 
                      placeholder="seu@email.com" 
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
                <CardFooter>
                  <Button type="submit" variant="secondary" className="w-full font-bold uppercase tracking-wide">
                    Criar Conta
                  </Button>
                </CardFooter>
              </form>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
