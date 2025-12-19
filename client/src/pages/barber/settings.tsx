import { useStore } from "@/lib/store";
import BarberLayout from "@/components/layout/BarberLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

export default function BarberSettings() {
  const { barbershops, updateBarbershop, currentUser } = useStore();
  const { toast } = useToast();
  
  // Get the current user's barbershop
  const shop = barbershops.find(s => s.id === currentUser?.barbershopId);
  
  if (!shop) {
    return (
      <BarberLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-white mb-4">Barbearia não encontrada</h2>
          <p className="text-muted-foreground">Não conseguimos encontrar sua barbearia.</p>
        </div>
      </BarberLayout>
    );
  }
  
  const defaultWorkingHours = {
    monday: { enabled: true, start: "09:00", end: "18:00" },
    tuesday: { enabled: true, start: "09:00", end: "18:00" },
    wednesday: { enabled: true, start: "09:00", end: "18:00" },
    thursday: { enabled: true, start: "09:00", end: "18:00" },
    friday: { enabled: true, start: "09:00", end: "18:00" },
    saturday: { enabled: true, start: "09:00", end: "13:00" },
    sunday: { enabled: false, start: "09:00", end: "18:00" },
    slotDuration: 60,
  };

  const [formData, setFormData] = useState({
    name: shop.name,
    phone: shop.phone,
    address: shop.address,
    description: shop.description,
    slug: shop.slug,
    workingHours: {
      ...defaultWorkingHours,
      ...shop.workingHours
    }
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Generate slug if not provided
    let slug = formData.slug.trim().toLowerCase();
    if (!slug) {
      slug = formData.name.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '');
    }
    
    updateBarbershop({ ...formData, slug });
    toast({
      title: "Configurações salvas",
      description: "As informações da barbearia foram atualizadas.",
    });
  };

  // Generate public link with slug - use the one from backend (shop.slug)
  const publicLink = `${window.location.origin}/barbearia/${shop.slug}/agendar`;

  return (
    <BarberLayout>
      <div className="space-y-8 max-w-4xl">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-white font-heading uppercase">Configurações</h2>
          <p className="text-muted-foreground">Personalize o perfil da sua barbearia.</p>
        </div>

        <Card className="bg-card/50 border-white/5">
          <CardHeader>
            <CardTitle>Perfil da Barbearia</CardTitle>
            <CardDescription>Informações visíveis para seus clientes.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome da Barbearia</Label>
                  <Input 
                    id="name" 
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="slug">Slug (URL)</Label>
                  <Input 
                    id="slug" 
                    value={formData.slug}
                    onChange={(e) => setFormData({...formData, slug: e.target.value})}
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descrição / Bio</Label>
                <Textarea 
                  id="description" 
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="bg-white/5 border-white/10 min-h-[100px]"
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="phone">Telefone / WhatsApp</Label>
                  <Input 
                    id="phone" 
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Endereço Completo</Label>
                  <Input 
                    id="address" 
                    value={formData.address}
                    onChange={(e) => setFormData({...formData, address: e.target.value})}
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>

              <Button type="submit" className="bg-primary text-primary-foreground">Salvar Alterações</Button>
            </form>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-white/5">
          <CardHeader>
            <CardTitle>Horários Padrão da Barbearia</CardTitle>
            <CardDescription>
              Estes são os horários padrão da barbearia. 
              <span className="block mt-1 text-yellow-400 font-medium">
                Cada barbeiro pode configurar seus próprios horários na página Agenda → aba "Meus Horários".
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 mb-4">
                <Label className="text-sm font-medium text-blue-400 block mb-3">Intervalo de Agendamento</Label>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({
                      ...formData,
                      workingHours: { ...formData.workingHours, slotDuration: 30 }
                    })}
                    className={`flex-1 py-2 px-4 rounded-md font-medium transition-all ${
                      formData.workingHours.slotDuration === 30
                        ? "bg-blue-600 text-white"
                        : "bg-white/5 border border-white/10 text-white hover:bg-white/10"
                    }`}
                  >
                    30 minutos
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({
                      ...formData,
                      workingHours: { ...formData.workingHours, slotDuration: 60 }
                    })}
                    className={`flex-1 py-2 px-4 rounded-md font-medium transition-all ${
                      formData.workingHours.slotDuration === 60
                        ? "bg-blue-600 text-white"
                        : "bg-white/5 border border-white/10 text-white hover:bg-white/10"
                    }`}
                  >
                    1 hora
                  </button>
                </div>
              </div>
              {Object.entries(formData.workingHours).filter(([day]) => !['slotDuration'].includes(day)).map(([day, hours]: [string, any]) => (
                <div key={day} className="flex items-center gap-4 p-3 bg-black/30 rounded-md border border-white/5">
                  <div className="w-24">
                    <Label className="capitalize text-sm font-medium">
                      {day === 'monday' ? 'Segunda' : 
                       day === 'tuesday' ? 'Terça' : 
                       day === 'wednesday' ? 'Quarta' : 
                       day === 'thursday' ? 'Quinta' : 
                       day === 'friday' ? 'Sexta' : 
                       day === 'saturday' ? 'Sábado' : 'Domingo'}
                    </Label>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={hours.enabled}
                      onChange={(e) => setFormData({
                        ...formData,
                        workingHours: {
                          ...formData.workingHours,
                          [day]: { ...hours, enabled: e.target.checked }
                        }
                      })}
                      className="w-4 h-4 cursor-pointer"
                    />
                    <span className="text-sm text-muted-foreground">Aberto</span>
                  </div>

                  {hours.enabled && (
                    <>
                      <Input
                        type="time"
                        value={hours.start}
                        onChange={(e) => setFormData({
                          ...formData,
                          workingHours: {
                            ...formData.workingHours,
                            [day]: { ...hours, start: e.target.value }
                          }
                        })}
                        className="w-24 bg-white/5 border-white/10"
                      />
                      <span className="text-muted-foreground">até</span>
                      <Input
                        type="time"
                        value={hours.end}
                        onChange={(e) => setFormData({
                          ...formData,
                          workingHours: {
                            ...formData.workingHours,
                            [day]: { ...hours, end: e.target.value }
                          }
                        })}
                        className="w-24 bg-white/5 border-white/10"
                      />
                    </>
                  )}
                </div>
              ))}
              <Button type="submit" className="bg-primary text-primary-foreground">Salvar Horários</Button>
            </form>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-white/5">
          <CardHeader>
            <CardTitle>Link de Agendamento</CardTitle>
            <CardDescription>Envie este link para seus clientes agendarem.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 p-4 rounded-md bg-black/30 border border-white/10">
              <code className="text-sm text-primary flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
                {publicLink}
              </code>
              <Button 
                variant="secondary" 
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(publicLink);
                  toast({ title: "Copiado!", description: "Link copiado para a área de transferência" });
                }}
              >
                Copiar
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </BarberLayout>
  );
}
