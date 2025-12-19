import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { Service } from "@/lib/store";
import ClientLayout from "@/components/layout/ClientLayout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { format, addDays, setHours, setMinutes } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Check, Clock, Calendar as CalendarIcon, Scissors, RefreshCw, User, CheckCircle, Users } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import { pt } from "date-fns/locale";

export default function BookingPage() {
  const [, params] = useRoute("/barbearia/:slug/agendar");
  const [, collaboratorParams] = useRoute("/barbearia/:slug/colaborador/:collaboratorSlug/agendar");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [shop, setShop] = useState<any>(null);
  const [shopServices, setShopServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]); // Track booked times
  const [clientName, setClientName] = useState(""); // Client name without account
  const [bookingSuccess, setBookingSuccess] = useState(false); // Track successful booking
  const [createdAppointmentId, setCreatedAppointmentId] = useState<string | null>(null);
  const [appointmentStatus, setAppointmentStatus] = useState<'pending' | 'confirmed'>('pending');
  const [collaborator, setCollaborator] = useState<any>(null); // Track collaborator for booking
  const [collaborators, setCollaborators] = useState<any[]>([]); // All collaborators for selection
  const [showCollaboratorSelection, setShowCollaboratorSelection] = useState(false); // Show collaborator selection step

  // Get slug from either route
  const shopSlug = params?.slug || collaboratorParams?.slug;
  const collaboratorSlug = collaboratorParams?.collaboratorSlug;

  // Function to load all collaborators for the barbershop
  const loadCollaborators = async (slug: string) => {
    try {
      const res = await fetch(`/api/barbershops/${slug}/collaborators`);
      if (res.ok) {
        const data = await res.json();
        setCollaborators(data.collaborators || []);
        console.log("✅ Colaboradores carregados:", data.collaborators?.length || 0);
        return data.collaborators || [];
      }
    } catch (err) {
      console.error("Error loading collaborators:", err);
    }
    return [];
  };

  // Function to load services from backend (all barbershop services)
  const loadServices = async (slug: string) => {
    try {
      const servicesRes = await fetch(`/barbershop/${slug}/services`);
      if (servicesRes.ok) {
        const servicesData = await servicesRes.json();
        setShopServices(Array.isArray(servicesData) ? servicesData : []);
        console.log("✅ Serviços carregados:", Array.isArray(servicesData) ? servicesData.length : 0);
      }
    } catch (err) {
      console.error("Error loading services:", err);
    }
  };

  // Function to load services by collaborator
  const loadCollaboratorServices = async (collaboratorId: string) => {
    try {
      const servicesRes = await fetch(`/api/collaborators/${collaboratorId}/services`);
      if (servicesRes.ok) {
        const servicesData = await servicesRes.json();
        setShopServices(servicesData.services || []);
        console.log("✅ Serviços do colaborador carregados:", servicesData.services?.length || 0);
      }
    } catch (err) {
      console.error("Error loading collaborator services:", err);
    }
  };

  // Function to load booked appointments
  const loadBookedSlots = async (shopId: string, selectedDate: Date) => {
    try {
      const response = await fetch(`/api/appointments?barbershopId=${shopId}`);
      if (response.ok) {
        const data = await response.json();
        const appointments = data.appointments || [];
        
        // Filter appointments for the selected date
        const dateStr = format(selectedDate, 'yyyy-MM-dd');
        const bookedTimes = appointments
          .filter((apt: any) => {
            const aptDate = format(new Date(apt.date), 'yyyy-MM-dd');
            return aptDate === dateStr && apt.status !== 'cancelled';
          })
          .map((apt: any) => format(new Date(apt.date), 'HH:mm'));
        
        setBookedSlots(bookedTimes);
        console.log("✅ Horários ocupados:", bookedTimes);
      }
    } catch (err) {
      console.error("Error loading booked slots:", err);
    }
  };

  // Refresh services manually - respects collaborator selection
  const handleRefreshServices = async () => {
    if (!shopSlug) return;
    setRefreshing(true);
    if (collaborator?.id) {
      await loadCollaboratorServices(collaborator.id);
    } else {
      await loadServices(shopSlug);
    }
    setRefreshing(false);
  };

  // Load barbershop, collaborator (if present), and services on mount
  useEffect(() => {
    const loadData = async () => {
      if (!shopSlug) {
        setError(true);
        setLoading(false);
        return;
      }

      try {
        // If collaboratorSlug is present, load collaborator first
        if (collaboratorSlug) {
          const collabRes = await fetch(`/api/collaborators/by-slug/${shopSlug}/${collaboratorSlug}`);
          if (!collabRes.ok) {
            console.error("Collaborator not found:", collaboratorSlug);
            setError(true);
            setLoading(false);
            return;
          }
          
          const collabData = await collabRes.json();
          setCollaborator(collabData.collaborator);
          setShop(collabData.barbershop);
          
          // Load ONLY the collaborator's services
          await loadCollaboratorServices(collabData.collaborator.id);
          setLoading(false);
          
          console.log(`✅ Loaded collaborator: ${collabData.collaborator.name}`);
        } else {
          // Regular barbershop booking (no collaborator) - show collaborator selection
          const shopRes = await fetch(`/api/barbershops/${shopSlug}`);
          if (!shopRes.ok) {
            console.error("Barbershop not found:", shopSlug);
            setError(true);
            setLoading(false);
            return;
          }
          
          const shopData = await shopRes.json();
          if (!shopData.barbershop) {
            setError(true);
            setLoading(false);
            return;
          }
          
          setShop(shopData.barbershop);
          
          // Load collaborators for selection
          const collabs = await loadCollaborators(shopSlug);
          if (collabs.length > 0) {
            setShowCollaboratorSelection(true);
            setStep(-1); // Start at collaborator selection step
            // Don't load services yet - wait for collaborator selection
          } else {
            // No collaborators, load all barbershop services
            await loadServices(shopSlug);
          }
          
          setLoading(false);
        }
        
        // Auto-refresh barbershop info only (not services - those depend on collaborator)
        const barbershopInterval = setInterval(async () => {
          try {
            const res = await fetch(`/api/barbershops/${shopSlug}`);
            if (res.ok) {
              const data = await res.json();
              if (data.barbershop) {
                setShop(data.barbershop);
              }
            }
          } catch (err) {
            console.error("Error refreshing barbershop:", err);
          }
        }, 60000);
        
        return () => {
          clearInterval(barbershopInterval);
        };
      } catch (err) {
        console.error("Error loading booking page:", err);
        setError(true);
        setLoading(false);
      }
    };

    loadData();
  }, [shopSlug, collaboratorSlug]);

  // Poll appointment status when waiting for confirmation
  useEffect(() => {
    if (!createdAppointmentId || !bookingSuccess || appointmentStatus === 'confirmed') return;

    const pollStatus = async () => {
      try {
        const response = await fetch(`/api/appointments/${createdAppointmentId}`);
        if (response.ok) {
          const data = await response.json();
          if (data.appointment?.status === 'confirmed') {
            setAppointmentStatus('confirmed');
            toast({
              title: "Confirmado!",
              description: "Seu agendamento foi confirmado pelo barbeiro!",
            });
          }
        }
      } catch (err) {
        console.error("Error polling appointment status:", err);
      }
    };

    // Poll every 3 seconds
    const interval = setInterval(pollStatus, 3000);
    pollStatus(); // Check immediately

    return () => clearInterval(interval);
  }, [createdAppointmentId, bookingSuccess, appointmentStatus, toast]);

  // Steps: -1 = Collaborator (if needed), 0 = Service, 1 = Date/Time, 2 = Confirm
  const [step, setStep] = useState(collaboratorSlug ? 0 : 0);
  const [selectedServices, setSelectedServices] = useState<Service[]>([]);
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  // Generate time slots from collaborator's hours ONLY (each barber has their own schedule)
  const generateTimeSlots = () => {
    if (!date) return [];
    
    // Use ONLY the selected collaborator's working hours
    const collabHours = collaborator?.workingHours;
    
    // Check if collaborator has their own hours configured
    const hasCollabHours = collabHours && Object.keys(collabHours).length > 0 && 
      (collabHours.monday || collabHours.tuesday || collabHours.wednesday || 
       collabHours.thursday || collabHours.friday || collabHours.saturday || collabHours.sunday);
    
    // If collaborator has no hours configured, return empty (they need to configure)
    if (!hasCollabHours) {
      // Fallback to shop hours only if no collaborator is selected
      if (!collaborator && shop?.workingHours) {
        const shopHours = shop.workingHours;
        const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const dayKey = dayNames[date.getDay()] as keyof typeof shopHours;
        const dayHours = shopHours[dayKey] as { enabled?: boolean; start?: string; end?: string } | undefined;
        
        if (!dayHours?.enabled) return [];
        
        const slots = [];
        const slotDuration = (shopHours as any).slotDuration || 60;
        const [startHour, startMin] = (dayHours.start || "09:00").split(':').map(Number);
        const [endHour, endMin] = (dayHours.end || "18:00").split(':').map(Number);
        
        let currentMinutes = startHour * 60 + startMin;
        const endMinutes = endHour * 60 + endMin;
        
        while (currentMinutes <= endMinutes) {
          const hours = Math.floor(currentMinutes / 60);
          const minutes = currentMinutes % 60;
          const timeSlot = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
          if (!bookedSlots.includes(timeSlot)) {
            slots.push(timeSlot);
          }
          currentMinutes += slotDuration;
        }
        return slots;
      }
      return [];
    }
    
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayKey = dayNames[date.getDay()] as keyof typeof collabHours;
    const dayHours = collabHours[dayKey] as { enabled?: boolean; start?: string; end?: string } | undefined;
    
    if (!dayHours?.enabled) return [];
    
    const slots = [];
    const slotDuration = (collabHours as any).slotDuration || 60;
    const [startHour, startMin] = (dayHours.start || "09:00").split(':').map(Number);
    const [endHour, endMin] = (dayHours.end || "18:00").split(':').map(Number);
    
    let currentMinutes = startHour * 60 + startMin;
    const endMinutes = endHour * 60 + endMin;
    
    while (currentMinutes <= endMinutes) {
      const hours = Math.floor(currentMinutes / 60);
      const minutes = currentMinutes % 60;
      const timeSlot = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
      
      if (!bookedSlots.includes(timeSlot)) {
        slots.push(timeSlot);
      }
      
      currentMinutes += slotDuration;
    }
    
    return slots;
  };

  const timeSlots = generateTimeSlots();

  // Reload booked slots when date changes, and auto-refresh every 15 seconds
  useEffect(() => {
    if (shop?.id && date) {
      loadBookedSlots(shop.id, date);
      
      // Auto-refresh booked slots every 15 seconds to catch rejections
      const interval = setInterval(() => {
        loadBookedSlots(shop.id, date);
      }, 15000);
      
      return () => clearInterval(interval);
    }
  }, [date, shop?.id]);

  const handleServiceToggle = (service: any) => {
    setSelectedServices(prev => 
      prev.find(s => s.id === service.id)
        ? prev.filter(s => s.id !== service.id)
        : [...prev, service]
    );
  };

  const handleContinueToTime = () => {
    if (selectedServices.length === 0) {
      toast({
        title: "Selecione um serviço",
        description: "Escolha pelo menos um serviço para continuar.",
        variant: "destructive"
      });
      return;
    }
    setStep(1);
  };

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time);
  };

  const totalPrice = selectedServices.reduce((sum: number, s: any) => sum + s.price, 0);
  const totalDuration = selectedServices.reduce((sum: number, s: any) => sum + s.durationMinutes, 0);

  const handleConfirm = async () => {
    if (selectedServices.length === 0 || !date || !selectedTime) return;
    
    if (!clientName.trim()) {
      toast({
        title: "Nome obrigatório",
        description: "Por favor, informe seu nome para confirmar o agendamento.",
        variant: "destructive"
      });
      return;
    }

    if (!shop) {
      toast({
        title: "Erro",
        description: "Barbearia não encontrada.",
        variant: "destructive"
      });
      return;
    }
    
    if (showCollaboratorSelection && !collaborator) {
      toast({
        title: "Profissional obrigatório",
        description: "Por favor, selecione um profissional para o atendimento.",
        variant: "destructive"
      });
      setStep(-1);
      return;
    }

    const [hours, minutes] = selectedTime.split(':').map(Number);
    const appointmentDate = setMinutes(setHours(date, hours), minutes);

    try {
      // Send appointment to backend API (no account required)
      // CRITICAL: Pass collaboratorId if booking through collaborator link
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barbershopId: shop.id,
          collaboratorId: collaborator?.id || null,
          clientId: `guest-${Date.now()}`, // Guest client ID
          clientName: clientName.trim(),
          serviceIds: selectedServices.map(s => s.id),
          date: appointmentDate.toISOString(),
          notes: collaborator ? `Agendado com ${collaborator.name}` : "Agendado via site",
          price: selectedServices.reduce((sum: number, s: any) => sum + s.price, 0),
        }),
      });

      if (!response.ok) throw new Error("Erro ao criar agendamento");

      const appointmentData = await response.json();
      setCreatedAppointmentId(appointmentData.appointment?.id || null);
      setAppointmentStatus('pending');

      toast({
        title: "Solicitação Enviada!",
        description: "Aguardando confirmação do barbeiro.",
      });

      // Show success state instead of redirecting
      setBookingSuccess(true);
    } catch (err) {
      console.error("Error confirming appointment:", err);
      toast({
        title: "Erro ao confirmar",
        description: "Houve um problema ao criar o agendamento.",
        variant: "destructive"
      });
    }
  };

  // Loading state
  if (loading) {
    return (
      <ClientLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </ClientLayout>
    );
  }

  // Error state
  if (error || !shop) {
    return (
      <ClientLayout>
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold text-white mb-4">Barbearia não encontrada</h1>
          <p className="text-muted-foreground">A barbearia que você está procurando não existe.</p>
        </div>
      </ClientLayout>
    );
  }

  // Main render
  return (
    <ClientLayout>
      <div className="grid gap-8 md:grid-cols-[1fr_300px]">
        <div className="space-y-8">
          {/* Header */}
          <div>
            <h1 className="text-3xl font-bold font-heading uppercase text-primary">{shop.name}</h1>
            {collaborator && (
              <div className="mt-2 bg-primary/10 border border-primary/30 rounded-lg p-3">
                <p className="text-primary font-medium">Agendando com: {collaborator.name}</p>
              </div>
            )}
            <p className="text-muted-foreground mt-2">{shop.description}</p>
            <p className="text-sm text-muted-foreground mt-1">{shop.address}</p>
          </div>

          {/* Progress Steps */}
          <div className="flex items-center gap-4 text-sm flex-wrap">
            {showCollaboratorSelection && (
              <>
                <div className={cn("flex items-center gap-2", step >= -1 ? "text-primary font-bold" : "text-muted-foreground")}>
                  <div className="flex h-6 w-6 items-center justify-center rounded-full border border-current">1</div>
                  Profissional
                </div>
                <div className="h-px w-8 bg-border" />
              </>
            )}
            <div className={cn("flex items-center gap-2", step >= 0 ? "text-primary font-bold" : "text-muted-foreground")}>
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-current">{showCollaboratorSelection ? 2 : 1}</div>
              Serviço
            </div>
            <div className="h-px w-8 bg-border" />
            <div className={cn("flex items-center gap-2", step >= 1 ? "text-primary font-bold" : "text-muted-foreground")}>
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-current">{showCollaboratorSelection ? 3 : 2}</div>
              Horário
            </div>
            <div className="h-px w-8 bg-border" />
            <div className={cn("flex items-center gap-2", step >= 2 ? "text-primary font-bold" : "text-muted-foreground")}>
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-current">{showCollaboratorSelection ? 4 : 3}</div>
              Confirmar
            </div>
          </div>

          {/* Step -1: Collaborator Selection */}
          {step === -1 && showCollaboratorSelection && (
            <div className="space-y-6 animate-in slide-in-from-left-4 duration-500">
              <div className="bg-primary/10 border border-primary/30 rounded-lg p-4">
                <p className="text-sm text-primary font-medium flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Escolha um profissional para atendê-lo
                </p>
              </div>
              
              {collaborators.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Nenhum profissional disponível no momento</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {collaborators.map((collab: any) => (
                    <Card 
                      key={collab.id}
                      className="cursor-pointer transition-all hover:border-primary hover:bg-primary/5 border-white/10"
                      onClick={() => {
                        setCollaborator(collab);
                        setSelectedServices([]); // Clear previous selections
                        loadCollaboratorServices(collab.id); // Load services for this collaborator
                        setStep(0);
                      }}
                      data-testid={`card-collaborator-${collab.id}`}
                    >
                      <CardContent className="p-6 flex flex-col items-center text-center">
                        <Avatar className="w-20 h-20 mb-4 border-2 border-primary/30">
                          <AvatarImage src={collab.avatarUrl} alt={collab.name} />
                          <AvatarFallback className="bg-gradient-to-br from-primary/30 to-primary/10 text-primary text-2xl">
                            {collab.name?.charAt(0)?.toUpperCase() || <User className="h-10 w-10" />}
                          </AvatarFallback>
                        </Avatar>
                        <h3 className="font-heading text-lg font-bold text-white">{collab.name}</h3>
                        <p className="text-sm text-muted-foreground mt-1">Profissional</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 1: Services */}
          {step === 0 && (
            <div className="space-y-6 animate-in slide-in-from-left-4 duration-500">
              <div className="flex justify-between items-center">
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 flex-1">
                  <p className="text-sm text-blue-400">Dica: Você pode selecionar múltiplos serviços! Por exemplo, Corte + Barba para uma experiência completa.</p>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleRefreshServices}
                  disabled={refreshing}
                  className="ml-4"
                  data-testid="button-refresh-services"
                >
                  <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                </Button>
              </div>
              {shopServices.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Nenhum serviço disponível no momento</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {shopServices.map((service: any) => {
                    const isSelected = selectedServices.find(s => s.id === service.id);
                    return (
                      <Card 
                        key={service.id} 
                        className={cn(
                          "cursor-pointer transition-all hover:border-primary group",
                          isSelected 
                            ? "border-primary bg-primary/10 ring-2 ring-primary/50" 
                            : "border-white/10 hover:bg-primary/5"
                        )}
                        onClick={() => handleServiceToggle(service)}
                      >
                        <CardHeader>
                          <CardTitle className="flex justify-between items-center">
                            <span>{service.name}</span>
                            <span className={cn("text-lg", isSelected ? "text-primary font-bold" : "text-muted-foreground")}>
                              R$ {service.price.toFixed(2)}
                            </span>
                          </CardTitle>
                          <CardDescription className="flex items-center gap-2">
                            <Clock className="h-3 w-3" /> {service.durationMinutes} min
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="flex items-start justify-between">
                          <p className="text-sm text-muted-foreground">{service.description}</p>
                          {isSelected && (
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-white ml-2 flex-shrink-0">
                              <Check className="h-4 w-4" />
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
              <div className="flex justify-between">
                {showCollaboratorSelection && (
                  <Button 
                    variant="ghost" 
                    onClick={() => {
                      setCollaborator(null);
                      setStep(-1);
                    }}
                    data-testid="button-back-to-collaborators"
                  >
                    Voltar
                  </Button>
                )}
                <div className={showCollaboratorSelection ? '' : 'ml-auto'}>
                  <Button 
                    onClick={handleContinueToTime}
                    disabled={selectedServices.length === 0 || shopServices.length === 0}
                    className={cn(
                      "text-primary-foreground transition-all",
                      selectedServices.length === 0 || shopServices.length === 0
                        ? "bg-gray-600 cursor-not-allowed opacity-50 hover:bg-gray-600"
                        : "bg-primary hover:bg-primary/90"
                    )}
                    data-testid="button-continue-services"
                  >
                    Continuar
                  </Button>
                </div>
              </div>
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
                      disabled={(d) => d < addDays(new Date(), -1)}
                      locale={pt}
                    />
                  </CardContent>
                </Card>

                <div className="space-y-4">
                  <h3 className="font-heading text-lg font-medium">Horários Disponíveis</h3>
                  {timeSlots.length === 0 ? (
                    <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-md text-center text-yellow-400">
                      <p className="text-sm">Barbearia fechada neste dia</p>
                    </div>
                  ) : (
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
                  )}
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
          {step === 2 && selectedServices.length > 0 && date && selectedTime && !bookingSuccess && (
            <Card className="border-primary/50 bg-card/50 animate-in zoom-in-95 duration-500">
              <CardHeader>
                <CardTitle>Resumo do Agendamento</CardTitle>
                <CardDescription>Informe seu nome e confirme o agendamento.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Client Name Input */}
                <div className="space-y-2">
                  <Label htmlFor="clientName" className="text-sm font-medium">Seu Nome</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="clientName"
                      placeholder="Digite seu nome"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="pl-10 bg-black/20 border-white/10 focus:border-primary"
                      data-testid="input-client-name"
                    />
                  </div>
                </div>

                <Separator className="bg-white/10" />

                <div className="space-y-3">
                  <p className="text-xs uppercase text-muted-foreground font-bold tracking-wider">Serviços Selecionados</p>
                  {selectedServices.map((service) => (
                    <div key={service.id} className="flex items-center gap-4 rounded-lg border border-white/10 p-4 bg-black/20">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/20 text-primary">
                        <Scissors className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="font-medium text-white">{service.name}</p>
                        <p className="text-sm text-muted-foreground">{service.durationMinutes} minutos • R$ {service.price.toFixed(2)}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <Separator className="bg-white/10" />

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

                <Separator className="bg-white/10" />

                <div className="bg-primary/10 border border-primary/20 rounded-lg p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-xs uppercase text-muted-foreground font-bold">Duração Total</p>
                      <p className="text-lg font-bold text-white">{totalDuration} minutos</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs uppercase text-muted-foreground font-bold">Total</p>
                      <p className="text-2xl font-bold text-primary">R$ {totalPrice.toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="ghost" onClick={() => setStep(1)}>Voltar</Button>
                <Button 
                  onClick={handleConfirm} 
                  disabled={!clientName.trim()}
                  className="bg-primary text-primary-foreground w-full md:w-auto md:px-8"
                >
                  <Check className="mr-2 h-4 w-4" /> Confirmar Agendamento
                </Button>
              </CardFooter>
            </Card>
          )}

          {/* Success State - Pending or Confirmed */}
          {bookingSuccess && date && selectedTime && (
            <Card className={cn(
              "bg-card/50 animate-in zoom-in-95 duration-500",
              appointmentStatus === 'confirmed' ? "border-green-500/50" : "border-yellow-500/50"
            )}>
              <CardContent className="py-12 text-center space-y-6">
                <div className="flex justify-center">
                  {appointmentStatus === 'confirmed' ? (
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-500/20 text-green-500 animate-in zoom-in-50 duration-300">
                      <CheckCircle className="h-10 w-10" />
                    </div>
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-yellow-500/20 text-yellow-500">
                      <Clock className="h-10 w-10" />
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold text-white">
                    {appointmentStatus === 'confirmed' ? 'Agendamento Confirmado!' : 'Agendamento Solicitado!'}
                  </h2>
                  <p className="text-muted-foreground">
                    Obrigado, <span className="text-white font-medium">{clientName}</span>!
                  </p>
                </div>
                <div className={cn(
                  "rounded-lg p-4 max-w-md mx-auto",
                  appointmentStatus === 'confirmed' 
                    ? "bg-green-500/10 border border-green-500/20" 
                    : "bg-yellow-500/10 border border-yellow-500/20"
                )}>
                  <p className={cn(
                    "text-sm font-medium",
                    appointmentStatus === 'confirmed' ? "text-green-400" : "text-yellow-400"
                  )}>
                    {appointmentStatus === 'confirmed' ? 'Confirmado pelo barbeiro' : 'Aguardando confirmação do barbeiro'}
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Dia <span className="font-bold text-white">{format(date, 'dd/MM', { locale: ptBR })}</span> às <span className="font-bold text-white">{selectedTime}</span>
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
                    {shop?.name} • {shop?.address}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground">
                  {appointmentStatus === 'confirmed' 
                    ? 'Seu horário está garantido. Até lá!' 
                    : 'O barbeiro irá confirmar seu horário em breve.'}
                </p>
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setBookingSuccess(false);
                    setStep(0);
                    setSelectedServices([]);
                    setSelectedTime(null);
                    setClientName("");
                    setCreatedAppointmentId(null);
                    setAppointmentStatus('pending');
                  }}
                  className="mt-4"
                >
                  Fazer Novo Agendamento
                </Button>
              </CardContent>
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
              <div className="space-y-2">
                <p className="text-xs uppercase text-muted-foreground font-bold tracking-wider">Serviços</p>
                {selectedServices.length > 0 ? (
                  <div className="space-y-2">
                    {selectedServices.map((service) => (
                      <div key={service.id} className="flex justify-between items-start bg-primary/10 p-2 rounded border border-primary/20">
                        <span className="text-sm font-medium">{service.name}</span>
                        <span className="text-sm text-primary font-bold">R$ {service.price.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Nenhum serviço selecionado</p>
                )}
              </div>
              <Separator className="bg-white/10" />
              <div className="space-y-1">
                <p className="text-xs uppercase text-muted-foreground font-bold tracking-wider">Data & Hora</p>
                <p className="font-medium text-sm">
                  {date && selectedTime 
                    ? `${format(date, 'dd/MM', { locale: ptBR })} às ${selectedTime}` 
                    : "Selecione..."}
                </p>
              </div>
              <Separator className="bg-white/10" />
              <div className="flex justify-between items-center pt-2">
                <div>
                  <p className="font-bold text-white">Total</p>
                  <p className="text-xs text-muted-foreground">{totalDuration} min</p>
                </div>
                <p className="font-bold text-primary text-xl">
                  R$ {totalPrice.toFixed(2)}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </ClientLayout>
  );
}
