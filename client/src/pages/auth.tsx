import { useState, useEffect } from "react";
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
  const { loginAsBarber, loginAsClient, registerAccount } = useStore();
  const { toast } = useToast();
  
  const [isSignup, setIsSignup] = useState(false);
  const [barbershopSlug, setBarbershopSlug] = useState<string | null>(null);
  const [tab, setTab] = useState("barber");
  
  // Pega o slug da barbearia da URL (query parameter)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("barbershop");
    if (slug) {
      setBarbershopSlug(slug);
      setTab("client"); // Se vem de link de agendamento, começa em cliente
    }
  }, []);
  
  // Login fields
  const [barberEmail, setBarberEmail] = useState("");
  const [barberPassword, setBarberPassword] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientPassword, setClientPassword] = useState("");
  
  // Signup fields
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupShopName, setSignupShopName] = useState("");

  const handleBarberLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barberEmail || !barberPassword) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha email e senha.",
        variant: "destructive"
      });
      return;
    }
    
    const success = loginAsBarber(barberEmail, barberPassword);
    if (!success) {
      toast({
        title: "Credenciais inválidas",
        description: "Email ou senha incorretos.",
        variant: "destructive"
      });
      return;
    }
    
    toast({
      title: "Bem-vindo, Barbeiro!",
      description: "Acesso ao painel administrativo concedido.",
    });
    setLocation("/barber/dashboard");
  };

  const handleClientLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientEmail || !clientPassword) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha email e senha.",
        variant: "destructive"
      });
      return;
    }
    
    const success = loginAsClient(clientEmail, clientPassword);
    if (!success) {
      toast({
        title: "Credenciais inválidas",
        description: "Email ou senha incorretos.",
        variant: "destructive"
      });
      return;
    }
    
    toast({
      title: "Bem-vindo!",
      description: "Você pode agendar seu corte agora.",
    });
    
    const redirectUrl = barbershopSlug 
      ? `/barbearia/${barbershopSlug}/agendar`
      : "/barbearia/royal-cuts/agendar";
    setLocation(redirectUrl);
  };

  const handleBarberSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupName || !signupEmail || !signupPassword || !signupShopName) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos.",
        variant: "destructive"
      });
      return;
    }

    const result = await registerAccount({
      email: signupEmail,
      password: signupPassword,
      name: signupName,
      role: 'barber',
      shopName: signupShopName
    });

    if (!result.success) {
      toast({
        title: "Email já cadastrado",
        description: "Este email já possui uma conta.",
        variant: "destructive"
      });
      return;
    }

    toast({
      title: "Conta criada com sucesso!",
      description: "Bem-vindo ao Agendei, seu período de teste de 7 dias começou!",
    });
    
    loginAsBarber(signupEmail, signupPassword);
    setLocation("/barber/dashboard");
  };

  const handleClientSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupName || !signupEmail || !signupPassword) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos.",
        variant: "destructive"
      });
      return;
    }

    const result = await registerAccount({
      email: signupEmail,
      password: signupPassword,
      name: signupName,
      role: 'client'
    });

    if (!result.success) {
      toast({
        title: "Email já cadastrado",
        description: "Este email já possui uma conta.",
        variant: "destructive"
      });
      return;
    }

    toast({
      title: "Conta criada com sucesso!",
      description: "Bem-vindo! Você pode agendar seu corte agora.",
    });
    
    loginAsClient(signupEmail, signupPassword);
    const redirectUrl = barbershopSlug 
      ? `/barbearia/${barbershopSlug}/agendar`
      : "/barbearia/royal-cuts/agendar";
    setLocation(redirectUrl);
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

        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <TabsList className={`w-full mb-6 bg-black/40 border border-white/10 p-1 ${barbershopSlug ? 'grid-cols-1' : 'grid grid-cols-2'}`}>
            {!barbershopSlug && (
              <TabsTrigger value="barber" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-heading tracking-wider uppercase">
                <Scissors className="mr-2 h-4 w-4" />
                Sou Barbeiro
              </TabsTrigger>
            )}
            <TabsTrigger value="client" className="data-[state=active]:bg-white data-[state=active]:text-black font-heading tracking-wider uppercase w-full">
              <User className="mr-2 h-4 w-4" />
              Sou Cliente
            </TabsTrigger>
          </TabsList>

          {!isSignup ? (
            <>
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
                    <CardFooter className="flex flex-col gap-4">
                      <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold uppercase tracking-wide">
                        Acessar Painel
                      </Button>
                      <p className="text-xs text-white/60 text-center">
                        Não tem conta ainda?{" "}
                        <span className="text-primary font-semibold cursor-pointer hover:underline" onClick={() => { setIsSignup(true); setSignupName(""); setSignupEmail(""); setSignupPassword(""); setSignupShopName(""); }}>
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
                    <CardFooter className="flex flex-col gap-4">
                      <Button type="submit" variant="secondary" className="w-full font-bold uppercase tracking-wide">
                        Entrar como Cliente
                      </Button>
                      <p className="text-xs text-white/60 text-center">
                        Não tem conta ainda?{" "}
                        <span className="text-blue-400 font-semibold cursor-pointer hover:underline" onClick={() => { setIsSignup(true); setSignupName(""); setSignupEmail(""); setSignupPassword(""); setSignupShopName(""); }}>
                          Crie uma conta agora
                        </span>
                      </p>
                    </CardFooter>
                  </form>
                </Card>
              </TabsContent>
            </>
          ) : (
            <>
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
                        <Label htmlFor="signup-name" className="text-white/80">Seu Nome</Label>
                        <Input 
                          id="signup-name" 
                          type="text" 
                          placeholder="João Silva" 
                          value={signupName}
                          onChange={(e) => setSignupName(e.target.value)}
                          className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-primary"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="signup-shop" className="text-white/80">Nome da Barbearia</Label>
                        <Input 
                          id="signup-shop" 
                          type="text" 
                          placeholder="Royal Cuts" 
                          value={signupShopName}
                          onChange={(e) => setSignupShopName(e.target.value)}
                          className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-primary"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="signup-email" className="text-white/80">Email</Label>
                        <Input 
                          id="signup-email" 
                          type="email" 
                          placeholder="seu@email.com" 
                          value={signupEmail}
                          onChange={(e) => setSignupEmail(e.target.value)}
                          className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-primary"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="signup-pass" className="text-white/80">Senha</Label>
                        <Input 
                          id="signup-pass" 
                          type="password" 
                          placeholder="••••••••" 
                          value={signupPassword}
                          onChange={(e) => setSignupPassword(e.target.value)}
                          className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-primary"
                        />
                      </div>
                    </CardContent>
                    <CardFooter className="flex flex-col gap-4">
                      <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold uppercase tracking-wide">
                        Criar Conta
                      </Button>
                      <p className="text-xs text-white/60 text-center">
                        Já tem conta?{" "}
                        <span className="text-primary font-semibold cursor-pointer hover:underline" onClick={() => { setIsSignup(false); setSignupName(""); setSignupEmail(""); setSignupPassword(""); setSignupShopName(""); }}>
                          Faça login
                        </span>
                      </p>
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
                        <Label htmlFor="client-signup-name" className="text-white/80">Seu Nome</Label>
                        <Input 
                          id="client-signup-name" 
                          type="text" 
                          placeholder="Pedro Santos" 
                          value={signupName}
                          onChange={(e) => setSignupName(e.target.value)}
                          className="bg-white/5 border-white/10 text-white placeholder:text-white/30"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="client-signup-email" className="text-white/80">Email</Label>
                        <Input 
                          id="client-signup-email" 
                          type="email" 
                          placeholder="seu@email.com" 
                          value={signupEmail}
                          onChange={(e) => setSignupEmail(e.target.value)}
                          className="bg-white/5 border-white/10 text-white placeholder:text-white/30"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="client-signup-pass" className="text-white/80">Senha</Label>
                        <Input 
                          id="client-signup-pass" 
                          type="password" 
                          placeholder="••••••••" 
                          value={signupPassword}
                          onChange={(e) => setSignupPassword(e.target.value)}
                          className="bg-white/5 border-white/10 text-white placeholder:text-white/30"
                        />
                      </div>
                    </CardContent>
                    <CardFooter className="flex flex-col gap-4">
                      <Button type="submit" variant="secondary" className="w-full font-bold uppercase tracking-wide">
                        Criar Conta
                      </Button>
                      <p className="text-xs text-white/60 text-center">
                        Já tem conta?{" "}
                        <span className="text-blue-400 font-semibold cursor-pointer hover:underline" onClick={() => { setIsSignup(false); setSignupName(""); setSignupEmail(""); setSignupPassword(""); setSignupShopName(""); }}>
                          Faça login
                        </span>
                      </p>
                    </CardFooter>
                  </form>
                </Card>
              </TabsContent>
            </>
          )}
        </Tabs>
      </div>
    </div>
  );
}
