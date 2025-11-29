import { useStore } from "@/lib/store";
import ClientLayout from "@/components/layout/ClientLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format, parseISO, isPast } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar, Clock, MapPin } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ClientAppointments() {
  const { appointments, services, barbershops, currentUser, updateAppointmentStatus } = useStore();
  const { toast } = useToast();

  // Filter for current logged in client
  const myAppointments = appointments
    .filter(a => a.clientId === currentUser?.id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleCancel = (id: string) => {
    if (confirm("Deseja cancelar este agendamento?")) {
      updateAppointmentStatus(id, 'cancelled');
      toast({
        title: "Agendamento cancelado",
        description: "O barbeiro será notificado.",
      });
    }
  };

  return (
    <ClientLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold font-heading uppercase text-white">Meus Agendamentos</h1>
          <p className="text-muted-foreground">Histórico e próximos cortes.</p>
        </div>

        <div className="space-y-4">
          {myAppointments.length === 0 ? (
            <Card className="bg-card/30 border-dashed border-white/10">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Calendar className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
                <h3 className="text-lg font-medium text-white">Nenhum agendamento</h3>
                <p className="text-muted-foreground">Você ainda não realizou nenhum agendamento.</p>
              </CardContent>
            </Card>
          ) : (
            myAppointments.map((app) => {
              const appointmentServices = services.filter(s => app.serviceIds.includes(s.id));
              const serviceNames = appointmentServices.map(s => s.name).join(' + ');
              const shop = barbershops.find(s => s.id === app.barbershopId);
              const date = parseISO(app.date);
              const isPastDate = isPast(date);

              return (
                <Card key={app.id} className={`border-white/5 transition-all ${isPastDate ? 'bg-card/20 opacity-70' : 'bg-card/50 hover:bg-card/60'}`}>
                  <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-heading text-xl font-bold text-white">
                            {serviceNames || "Serviço"}
                          </h3>
                          <Badge variant={
                            app.status === 'confirmed' ? 'default' : 
                            app.status === 'completed' ? 'secondary' : 
                            app.status === 'cancelled' ? 'destructive' : 'outline'
                          } className={
                            app.status === 'confirmed' ? 'bg-green-500/20 text-green-500 hover:bg-green-500/30' : ''
                          }>
                            {app.status === 'pending' ? 'Aguardando' : 
                             app.status === 'confirmed' ? 'Confirmado' : 
                             app.status === 'completed' ? 'Concluído' : 'Cancelado'}
                          </Badge>
                        </div>
                        <p className="text-primary font-medium">{shop?.name}</p>
                      </div>

                      <div className="flex flex-col md:items-end gap-1 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          {format(date, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          {format(date, "HH:mm")}
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          {shop?.address}
                        </div>
                      </div>

                      {!isPastDate && app.status !== 'cancelled' && app.status !== 'completed' && (
                        <div className="flex items-center gap-2 md:border-l md:border-white/10 md:pl-6">
                          <Button 
                            variant="destructive" 
                            size="sm" 
                            className="w-full md:w-auto"
                            onClick={() => handleCancel(app.id)}
                          >
                            Cancelar
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </ClientLayout>
  );
}
