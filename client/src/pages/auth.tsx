import { useState } from "react";
import { useLocation } from "wouter";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Scissors, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import heroBg from "@assets/generated_images/dark_moody_barbershop_interior_background.png";
import logoUrl from "@assets/logo_agendei.png";

type AuthMode = 'barber-login' | 'barber-signup' | 'collaborator-login';

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const { loginAsBarber, registerAccount, loginAsCollaborator } = useStore();
  const { toast } = useToast();
  
  const [authMode, setAuthMode] = useState<AuthMode>('barber-login');
  
  const [barberEmail, setBarberEmail] = useState("");
  const [barberPassword, setBarberPassword] = useState("");
  
  const [collabEmail, setCollabEmail] = useState("");
  const [collabPassword, setCollabPassword] = useState("");
  
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupShopName, setSignupShopName] = useState("");

  const handleBarberLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barberEmail || !barberPassword) {
      toast({ title: "Campos obrigatórios", description: "Preencha email e senha.", variant: "destructive" });
      return;
    }
    
    const success = loginAsBarber(barberEmail, barberPassword);
    if (!success) {
      toast({ title: "Credenciais inválidas", description: "Email ou senha incorretos.", variant: "destructive" });
      return;
    }
    
    toast({ title: "Bem-vindo, Barbeiro!", description: "Acesso ao painel administrativo concedido." });
    setLocation("/barber/dashboard");
  };

  const handleCollaboratorLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabEmail || !collabPassword) {
      toast({ title: "Campos obrigatórios", description: "Preencha email e senha.", variant: "destructive" });
      return;
    }
    
    const success = await loginAsCollaborator(collabEmail, collabPassword);
    if (!success) {
      toast({ title: "Credenciais inválidas", description: "Email ou senha incorretos.", variant: "destructive" });
      return;
    }
    
    toast({ title: "Bem-vindo, Colaborador!", description: "Acesso ao painel concedido." });
    setLocation("/barber/dashboard");
  };

  const handleBarberSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupName || !signupEmail || !signupPassword || !signupShopName) {
      toast({ title: "Campos obrigatórios", description: "Preencha todos os campos.", variant: "destructive" });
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
      toast({ title: "Email já cadastrado", description: "Este email já possui uma conta.", variant: "destructive" });
      return;
    }

    toast({ title: "Conta criada com sucesso!", description: "Bem-vindo ao Agendei, seu período de teste de 7 dias começou!" });
    loginAsBarber(signupEmail, signupPassword);
    setLocation("/barber/dashboard");
  };

  const resetFields = () => {
    setBarberEmail(""); setBarberPassword("");
    setCollabEmail(""); setCollabPassword("");
    setSignupName(""); setSignupEmail(""); setSignupPassword(""); setSignupShopName("");
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background">
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img src={heroBg} alt="Barbershop Background" className="h-full w-full object-cover opacity-40 blur-sm grayscale-[30%]" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent" />
      </div>

      <div className="z-10 w-full max-w-md px-4 animate-in zoom-in-95 duration-500">
        <div className="mb-8 flex flex-col items-center text-center">
          <img src={logoUrl} className="h-32 w-auto object-contain mb-4 drop-shadow-2xl" alt="Agendei Logo" />
          <p className="text-muted-foreground text-lg font-medium">Sistema de gestão premium para barbearias</p>
        </div>

        {authMode === 'barber-login' && (
          <Card className="border-white/10 bg-black/60 backdrop-blur-xl shadow-2xl">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-2">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/20">
                  <Scissors className="h-6 w-6 text-primary" />
                </div>
              </div>
              <CardTitle className="text-xl text-white">Painel do Barbeiro</CardTitle>
              <CardDescription>Gerencie sua barbearia, agenda e finanças.</CardDescription>
            </CardHeader>
            <form onSubmit={handleBarberLogin}>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="barber-email" className="text-white/80">Email</Label>
                  <Input id="barber-email" type="email" placeholder="seu@email.com" value={barberEmail} onChange={(e) => setBarberEmail(e.target.value)} className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-primary" data-testid="input-barber-email" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="barber-pass" className="text-white/80">Senha</Label>
                  <Input id="barber-pass" type="password" placeholder="••••••••" value={barberPassword} onChange={(e) => setBarberPassword(e.target.value)} className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-primary" data-testid="input-barber-password" />
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-4">
                <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold uppercase tracking-wide" data-testid="button-login">Acessar Painel</Button>
                <p className="text-xs text-white/60 text-center">
                  Não tem conta ainda?{" "}
                  <span className="text-primary font-semibold cursor-pointer hover:underline" onClick={() => { resetFields(); setAuthMode('barber-signup'); }} data-testid="link-signup">
                    Crie agora e ganhe 7 dias de teste grátis
                  </span>
                </p>
                <p className="text-xs text-white/60 text-center">
                  É colaborador?{" "}
                  <span className="text-primary font-semibold cursor-pointer hover:underline" onClick={() => { resetFields(); setAuthMode('collaborator-login'); }} data-testid="link-collaborator-login">
                    Entre aqui
                  </span>
                </p>
              </CardFooter>
            </form>
          </Card>
        )}

        {authMode === 'collaborator-login' && (
          <Card className="border-white/10 bg-black/60 backdrop-blur-xl shadow-2xl">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-2">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/20">
                  <Users className="h-6 w-6 text-primary" />
                </div>
              </div>
              <CardTitle className="text-xl text-white">Acesso Colaborador</CardTitle>
              <CardDescription>Entre com suas credenciais de colaborador.</CardDescription>
            </CardHeader>
            <form onSubmit={handleCollaboratorLogin}>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="collab-email" className="text-white/80">Email</Label>
                  <Input id="collab-email" type="email" placeholder="seu@email.com" value={collabEmail} onChange={(e) => setCollabEmail(e.target.value)} className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-primary" data-testid="input-collab-email" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="collab-pass" className="text-white/80">Senha</Label>
                  <Input id="collab-pass" type="password" placeholder="••••••••" value={collabPassword} onChange={(e) => setCollabPassword(e.target.value)} className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-primary" data-testid="input-collab-password" />
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-4">
                <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold uppercase tracking-wide" data-testid="button-collab-login">Entrar como Colaborador</Button>
                <p className="text-xs text-white/60 text-center">
                  É dono de barbearia?{" "}
                  <span className="text-primary font-semibold cursor-pointer hover:underline" onClick={() => { resetFields(); setAuthMode('barber-login'); }} data-testid="link-barber-login">
                    Faça login como barbeiro
                  </span>
                </p>
              </CardFooter>
            </form>
          </Card>
        )}

        {authMode === 'barber-signup' && (
          <Card className="border-white/10 bg-black/60 backdrop-blur-xl shadow-2xl">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-2">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/20">
                  <Scissors className="h-6 w-6 text-primary" />
                </div>
              </div>
              <CardTitle className="text-xl text-white">Criar Conta</CardTitle>
              <CardDescription className="flex items-center justify-center gap-2">
                <span className="inline-block bg-primary/20 text-primary px-2 py-1 rounded text-xs font-bold">TESTE GRÁTIS 7 DIAS</span>
                Sem cartão necessário
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleBarberSignup}>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-name" className="text-white/80">Seu Nome</Label>
                  <Input id="signup-name" type="text" placeholder="João Silva" value={signupName} onChange={(e) => setSignupName(e.target.value)} className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-primary" data-testid="input-signup-name" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-shop" className="text-white/80">Nome da Barbearia</Label>
                  <Input id="signup-shop" type="text" placeholder="Royal Cuts" value={signupShopName} onChange={(e) => setSignupShopName(e.target.value)} className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-primary" data-testid="input-signup-shop" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-email" className="text-white/80">Email</Label>
                  <Input id="signup-email" type="email" placeholder="seu@email.com" value={signupEmail} onChange={(e) => setSignupEmail(e.target.value)} className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-primary" data-testid="input-signup-email" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-pass" className="text-white/80">Senha</Label>
                  <Input id="signup-pass" type="password" placeholder="••••••••" value={signupPassword} onChange={(e) => setSignupPassword(e.target.value)} className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-primary" data-testid="input-signup-password" />
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-4">
                <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold uppercase tracking-wide" data-testid="button-signup">Criar Conta</Button>
                <p className="text-xs text-white/60 text-center">
                  Já tem conta?{" "}
                  <span className="text-primary font-semibold cursor-pointer hover:underline" onClick={() => { resetFields(); setAuthMode('barber-login'); }} data-testid="link-login">
                    Faça login
                  </span>
                </p>
              </CardFooter>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
