import { useStore } from "@/lib/store";
import ClientLayout from "@/components/layout/ClientLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format, parseISO, isPast, isFuture } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar, Clock, MapPin, CheckCircle, AlertCircle, XCircle, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";

export default function ClientAppointments() {
  const { appointments, services, barbershops, currentUser } = useStore();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [clientAppointments, setClientAppointments] = useState<any[]>([]);
  const [barbershopCache, setBarbershopCache] = useState<any>({});

  // Fetch barbershop data from backend - ALWAYS fresh, no cache
  const getBarbershopData = async (barbershopId: string) => {
    try {
      // Always fetch fresh data - no cache, always bypass
      const res = await fetch(`/api/barbershops/${barbershopId}`, {
        headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate', 'Pragma': 'no-cache' }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.barbershop) {
          setBarbershopCache((prev: any) => ({...prev, [barbershopId]: data.barbershop}));
          return data.barbershop;
        }
      }
    } catch (err) {
      console.error("Error fetching barbershop:", err);
    }
    return null;
  };

  // Sync appointments from API
  const syncAppointments = async () => {
    setLoading(true);
    try {
      // Clear barbershop cache on every sync to ensure fresh data
      setBarbershopCache({});

      // Fetch all appointments and filter client ones
      const allRes = await fetch('/api/appointments?barbershopId=*', {
        headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate', 'Pragma': 'no-cache' }
      });
      if (allRes.ok) {
        const data = await allRes.json();
        const filtered = (data.appointments || [])
          .filter((a: any) => a.clientId === currentUser?.id)
          .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setClientAppointments(filtered);

        // Pre-load barbershop data for all appointments - always fresh
        const barbershopIds = Array.from(new Set(filtered.map((a: any) => a.barbershopId)));
        for (const id of barbershopIds) {
          await getBarbershopData(id);
        }
      }
    } catch (err) {
      console.error("Error syncing appointments:", err);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (currentUser?.id) {
      syncAppointments();
      // Auto-refresh every 10 seconds
      const interval = setInterval(syncAppointments, 10000);
      return () => clearInterval(interval);
    }
  }, [currentUser?.id]);

  // Filter for current logged in client from store
  const myAppointments = clientAppointments.length > 0 
    ? clientAppointments
    : appointments
        .filter(a => a.clientId === currentUser?.id)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleCancel = async (id: string, barbershopId: string) => {
    if (confirm("Deseja cancelar este agendamento?")) {
      try {
        const res = await fetch(`/api/appointments/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'cancelled', barbershopId })
        });
        if (res.ok) {
          toast({
            title: "Agendamento cancelado",
            description: "O barbeiro será notificado.",
          });
          syncAppointments();
        }
      } catch (err) {
        console.error("Error cancelling appointment:", err);
      }
    }
  };

  const upcomingAppointments = myAppointments.filter(a => isFuture(parseISO(a.date)) && a.status !== 'cancelled');
  const pastAppointments = myAppointments.filter(a => !isFuture(parseISO(a.date)) || a.status === 'cancelled');

  const getStatusIcon = (status: string) => {
    switch(status) {
      case 'confirmed': return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'pending': return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case 'completed': return <CheckCircle className="h-5 w-5 text-blue-500" />;
      case 'cancelled': return <XCircle className="h-5 w-5 text-red-500" />;
      default: return <AlertCircle className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'confirmed': return 'bg-green-500/20 text-green-500 hover:bg-green-500/30 border-green-500/30';
      case 'pending': return 'bg-yellow-500/20 text-yellow-500 hover:bg-yellow-500/30 border-yellow-500/30';
      case 'completed': return 'bg-blue-500/20 text-blue-500 hover:bg-blue-500/30 border-blue-500/30';
      case 'cancelled': return 'bg-red-500/20 text-red-500 hover:bg-red-500/30 border-red-500/30';
      default: return 'bg-gray-500/20 text-gray-500 hover:bg-gray-500/30 border-gray-500/30';
    }
  };

  const getStatusLabel = (status: string) => {
    switch(status) {
      case 'pending': return 'Aguardando confirmação';
      case 'confirmed': return 'Confirmado pelo barbeiro';
      case 'completed': return 'Concluído';
      case 'cancelled': return 'Cancelado';
      default: return status;
    }
  };

  return (
    <ClientLayout>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold font-heading uppercase text-white">Meus Agendamentos</h1>
            <p className="text-muted-foreground">Histórico e próximos cortes.</p>
          </div>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => syncAppointments()}
            disabled={loading}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>

        {/* Upcoming Appointments */}
        {upcomingAppointments.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-primary uppercase">Próximos Agendamentos</h2>
            <div className="space-y-3">
              {upcomingAppointments.map((app) => {
                const appointmentServices = services.filter(s => app.serviceIds?.includes(s.id));
                const serviceNames = appointmentServices.map(s => s.name).join(' + ') || "Serviço";
                const shop = barbershopCache[app.barbershopId] || barbershops.find(s => s.id === app.barbershopId);
                const date = parseISO(app.date);

                return (
                  <Card key={app.id} className="border-white/10 bg-gradient-to-r from-primary/10 to-primary/5 hover:border-primary/50 transition-all">
                    <CardContent className="p-5">
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-3">
                              {getStatusIcon(app.status)}
                              <div>
                                <h3 className="font-heading text-lg font-bold text-white">{serviceNames}</h3>
                                <p className="text-sm text-muted-foreground">{shop?.name}</p>
                              </div>
                            </div>
                          </div>
                          <Badge className={`${getStatusColor(app.status)} border`}>
                            {getStatusLabel(app.status)}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-3 gap-3 text-sm">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            {format(date, "dd 'de' MMM", { locale: ptBR })}
                          </div>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Clock className="h-4 w-4" />
                            {format(date, "HH:mm")}
                          </div>
                          <div className="flex flex-col gap-1">
                            <div className="flex items-start gap-2 text-muted-foreground">
                              <MapPin className="h-4 w-4 mt-0.5 flex-shrink-0" />
                              <div className="text-xs leading-tight">
                                <p>{shop?.address || "Endereço não informado"}</p>
                                {shop?.phone && <p className="text-primary mt-1">{shop.phone}</p>}
                              </div>
                            </div>
                          </div>
                        </div>

                        {app.status === 'pending' && (
                          <div className="pt-2 border-t border-white/10">
                            <p className="text-xs text-yellow-400 mb-3">Status: Aguardando o barbeiro confirmar seu agendamento</p>
                            <Button 
                              variant="destructive" 
                              size="sm"
                              onClick={() => handleCancel(app.id, app.barbershopId)}
                              className="w-full"
                            >
                              Cancelar Agendamento
                            </Button>
                          </div>
                        )}

                        {app.status === 'confirmed' && (
                          <div className="pt-2 border-t border-white/10 bg-green-500/10 -mx-5 -mb-5 px-5 py-3 rounded-b border-t border-green-500/20">
                            <p className="text-sm text-green-400 font-medium">✓ Seu agendamento foi confirmado! Nos vemos em breve.</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Past & Cancelled Appointments */}
        {pastAppointments.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-muted-foreground uppercase">Histórico</h2>
            <div className="space-y-2">
              {pastAppointments.map((app) => {
                const appointmentServices = services.filter(s => app.serviceIds?.includes(s.id));
                const serviceNames = appointmentServices.map(s => s.name).join(' + ') || "Serviço";
                const shop = barbershopCache[app.barbershopId] || barbershops.find(s => s.id === app.barbershopId);
                const date = parseISO(app.date);

                return (
                  <Card key={app.id} className="border-white/5 bg-card/20 opacity-75">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 flex-1">
                          {getStatusIcon(app.status)}
                          <div className="min-w-0">
                            <p className="font-medium text-white truncate">{serviceNames}</p>
                            <p className="text-xs text-muted-foreground">{shop?.name} • {format(date, "dd 'de' MMM", { locale: ptBR })}</p>
                          </div>
                        </div>
                        <Badge className={`${getStatusColor(app.status)} border`}>
                          {getStatusLabel(app.status)}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Empty State */}
        {myAppointments.length === 0 && (
          <Card className="bg-card/30 border-dashed border-white/10">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Calendar className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
              <h3 className="text-lg font-medium text-white">Nenhum agendamento</h3>
              <p className="text-muted-foreground">Você ainda não realizou nenhum agendamento.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </ClientLayout>
  );
}
