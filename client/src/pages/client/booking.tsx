import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useStore, Service } from "@/lib/store";
import ClientLayout from "@/components/layout/ClientLayout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { format, addDays, isSameDay, setHours, setMinutes } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Check, Clock, Calendar as CalendarIcon, Scissors } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";

export default function BookingPage() {
  const [, params] = useRoute("/barbearia/:slug/agendar");
  const [, setLocation] = useLocation();
  const { barbershops, services, addAppointment, currentUser } = useStore();
  const { toast } = useToast();

  const shopSlug = params?.slug;
  const shop = barbershops.find(s => s.slug === shopSlug);
  
  if (!shop) {
    return (
      <ClientLayout>
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold text-white mb-4">Barbearia não encontrada</h1>
          <p className="text-muted-foreground">A barbearia que você está procurando não existe.</p>
        </div>
      </ClientLayout>
    );
  }
  
  const shopServices = services.filter(s => s.barbershopId === shop.id && s.active);

  // Steps: 0 = Service, 1 = Date/Time, 2 = Confirm
  const [step, setStep] = useState(0);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  // Mock time slots
  const timeSlots = [
    "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"
  ];

  const handleServiceSelect = (service: Service) => {
    setSelectedService(service);
    setStep(1);
  };

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time);
  };

  const handleConfirm = () => {
    if (!selectedService || !date || !selectedTime) return;
    
    if (!currentUser) {
      toast({
        title: "Login necessário",
        description: "Por favor, faça login para confirmar o agendamento.",
        variant: "destructive"
      });
      // In a real app, redirect to login with return URL
      setLocation("/auth");
      return;
    }

    const [hours, minutes] = selectedTime.split(':').map(Number);
    const appointmentDate = setMinutes(setHours(date, hours), minutes);

    addAppointment({
      barbershopId: shop.id,
      clientId: currentUser.id,
      serviceId: selectedService.id,
      date: appointmentDate.toISOString(),
      notes: "Agendado via site",
    });

    toast({
      title: "Agendamento Confirmado!",
      description: `Te esperamos dia ${format(date, 'dd/MM')} às ${selectedTime}.`,
    });

    setLocation("/client/appointments");
  };

  return (
    <ClientLayout>
      <div className="grid gap-8 md:grid-cols-[1fr_300px]">
        <div className="space-y-8">
          {/* Header */}
          <div>
            <h1 className="text-3xl font-bold font-heading uppercase text-primary">{shop.name}</h1>
            <p className="text-muted-foreground mt-2">{shop.description}</p>
            <p className="text-sm text-muted-foreground mt-1">{shop.address}</p>
          </div>

          {/* Progress Steps */}
          <div className="flex items-center gap-4 text-sm">
            <div className={cn("flex items-center gap-2", step >= 0 ? "text-primary font-bold" : "text-muted-foreground")}>
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-current">1</div>
              Serviço
            </div>
            <div className="h-px w-8 bg-border" />
            <div className={cn("flex items-center gap-2", step >= 1 ? "text-primary font-bold" : "text-muted-foreground")}>
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-current">2</div>
              Horário
            </div>
            <div className="h-px w-8 bg-border" />
            <div className={cn("flex items-center gap-2", step >= 2 ? "text-primary font-bold" : "text-muted-foreground")}>
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-current">3</div>
              Confirmar
            </div>
          </div>

          {/* Step 1: Services */}
          {step === 0 && (
            <div className="grid gap-4 md:grid-cols-2 animate-in slide-in-from-left-4 duration-500">
              {shopServices.map((service) => (
                <Card 
                  key={service.id} 
                  className="cursor-pointer transition-all hover:border-primary hover:bg-primary/5 group"
                  onClick={() => handleServiceSelect(service)}
                >
                  <CardHeader>
                    <CardTitle className="flex justify-between items-center">
                      <span>{service.name}</span>
                      <span className="text-primary">R$ {service.price.toFixed(2)}</span>
                    </CardTitle>
                    <CardDescription className="flex items-center gap-2">
                      <Clock className="h-3 w-3" /> {service.durationMinutes} min
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{service.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Step 2: Date & Time */}
          {step === 1 && (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
              <div className="grid gap-8 md:grid-cols-2">
                <Card className="border-white/10 bg-card/50">
                  <CardContent className="p-4">
                    <Calendar
                      mode="single"
                      selected={date}
                      onSelect={setDate}
                      className="rounded-md border border-white/5"
                      disabled={(date) => date < addDays(new Date(), -1)}
                      locale={ptBR}
                    />
                  </CardContent>
                </Card>

                <div className="space-y-4">
                  <h3 className="font-heading text-lg font-medium">Horários Disponíveis</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {timeSlots.map((time) => (
                      <Button
                        key={time}
                        variant={selectedTime === time ? "default" : "outline"}
                        className={cn(
                          "w-full", 
                          selectedTime === time ? "bg-primary text-primary-foreground border-primary" : "border-white/10 hover:border-primary/50"
                        )}
                        onClick={() => handleTimeSelect(time)}
                      >
                        {time}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
              
              <div className="flex justify-between">
                <Button variant="ghost" onClick={() => setStep(0)}>Voltar</Button>
                <Button 
                  onClick={() => setStep(2)} 
                  disabled={!date || !selectedTime}
                  className="bg-primary text-primary-foreground"
                >
                  Continuar
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Confirm */}
          {step === 2 && selectedService && date && selectedTime && (
            <Card className="border-primary/50 bg-card/50 animate-in zoom-in-95 duration-500">
              <CardHeader>
                <CardTitle>Resumo do Agendamento</CardTitle>
                <CardDescription>Confira os detalhes antes de finalizar.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4 rounded-lg border border-white/10 p-4 bg-black/20">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/20 text-primary">
                    <Scissors className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-medium text-white">{selectedService.name}</p>
                    <p className="text-sm text-muted-foreground">{selectedService.durationMinutes} minutos • R$ {selectedService.price.toFixed(2)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-lg border border-white/10 p-4 bg-black/20">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/20 text-primary">
                    <CalendarIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-medium text-white">
                      {format(date, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                    </p>
                    <p className="text-sm text-muted-foreground">às {selectedTime}</p>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="ghost" onClick={() => setStep(1)}>Voltar</Button>
                <Button onClick={handleConfirm} className="bg-primary text-primary-foreground w-full md:w-auto md:px-8">
                  <Check className="mr-2 h-4 w-4" /> Confirmar Agendamento
                </Button>
              </CardFooter>
            </Card>
          )}
        </div>

        {/* Sidebar Summary (Desktop) */}
        <div className="hidden md:block">
          <Card className="sticky top-24 border-white/10 bg-card/50">
            <CardHeader>
              <CardTitle className="text-lg">Sua Reserva</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1">
                <p className="text-xs uppercase text-muted-foreground font-bold tracking-wider">Serviço</p>
                <p className="font-medium">{selectedService?.name || "Selecione..."}</p>
              </div>
              <Separator className="bg-white/10" />
              <div className="space-y-1">
                <p className="text-xs uppercase text-muted-foreground font-bold tracking-wider">Data & Hora</p>
                <p className="font-medium">
                  {date && selectedTime 
                    ? `${format(date, 'dd/MM', { locale: ptBR })} às ${selectedTime}` 
                    : "Selecione..."}
                </p>
              </div>
              <Separator className="bg-white/10" />
              <div className="flex justify-between items-center pt-2">
                <p className="font-bold text-white">Total</p>
                <p className="font-bold text-primary text-xl">
                  R$ {selectedService?.price.toFixed(2) || "0.00"}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </ClientLayout>
  );
}
