import { useState, useCallback, useEffect } from "react";
import { useStore, AppointmentStatus } from "@/lib/store";
import BarberLayout from "@/components/layout/BarberLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format, parseISO, isToday, isTomorrow, isPast } from "date-fns";
import { ptBR } from "date-fns/locale";
import { MoreHorizontal, Check, X, CheckCircle2, Bell } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useAgendaUpdates } from "@/hooks/useAgendaUpdates";

export default function BarberAgenda() {
  const { appointments, services, updateAppointmentStatus, getClientNameById, currentUser, syncAppointmentsFromAPI } = useStore();
  const [updateCounter, setUpdateCounter] = useState(0);
  const [showNotificationPulse, setShowNotificationPulse] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [lastNewAppointment, setLastNewAppointment] = useState<any>(null);
  const [previousAppointmentsCount, setPreviousAppointmentsCount] = useState(0);
  const [newNotificationAppointments, setNewNotificationAppointments] = useState<string[]>([]);
  const [myAutoAccept, setMyAutoAccept] = useState(false);
  const [isUpdatingAutoAccept, setIsUpdatingAutoAccept] = useState(false);

  // Load the logged-in collaborator's auto-accept setting
  useEffect(() => {
    if (currentUser?.collaboratorId && currentUser?.barbershopId) {
      fetch(`/api/collaborators?barbershopId=${currentUser.barbershopId}`)
        .then(r => r.json())
        .then(data => {
          const myCollab = data.collaborators?.find((c: any) => c.id === currentUser.collaboratorId);
          if (myCollab) {
            setMyAutoAccept(myCollab.autoAcceptAppointments || false);
          }
        })
        .catch(err => console.error('Error fetching collaborator:', err));
    }
  }, [currentUser?.collaboratorId, currentUser?.barbershopId]);

  // Toggle MY auto-accept setting (individual collaborator)
  const handleMyAutoAcceptToggle = async (checked: boolean) => {
    if (!currentUser?.collaboratorId || !currentUser?.barbershopId) return;
    setIsUpdatingAutoAccept(true);
    try {
      const res = await fetch(`/api/collaborators/${currentUser.collaboratorId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          barbershopId: currentUser.barbershopId,
          autoAcceptAppointments: checked 
        })
      });
      if (res.ok) {
        setMyAutoAccept(checked);
      }
    } catch (err) {
      console.error('Error updating auto-accept:', err);
    } finally {
      setIsUpdatingAutoAccept(false);
    }
  };

  const handleNewAppointment = useCallback(() => {
    // Trigger a re-render by updating counter
    setUpdateCounter(prev => prev + 1);
    // Show pulse animation
    setShowNotificationPulse(true);
    setTimeout(() => setShowNotificationPulse(false), 1000);
  }, []);

  // Filter appointments: 
  // - Collaborators see only their own appointments (where collaboratorId matches)
  // - Owners see only appointments WITHOUT a collaborator (collaboratorId is null/undefined)
  const isCollaborator = currentUser?.collaboratorId != null;
  const myAppointments = isCollaborator 
    ? appointments.filter(a => a.collaboratorId === currentUser.collaboratorId)
    : appointments.filter(a => !a.collaboratorId);

  // Track new appointments for modal (using filtered appointments)
  useEffect(() => {
    const newCount = myAppointments.length;
    if (newCount > previousAppointmentsCount && newCount > 0) {
      // Find appointments that are new (not seen before)
      const newAppts = myAppointments.filter(a => !newNotificationAppointments.includes(a.id));
      
      if (newAppts.length > 0) {
        // Add these to the new notification list
        setNewNotificationAppointments(prev => [...prev, ...newAppts.map(a => a.id)]);
        setShowNotificationModal(true);
      }
      
      setPreviousAppointmentsCount(newCount);
    }
  }, [myAppointments, previousAppointmentsCount, newNotificationAppointments]);

  // Close modal handler
  const handleNotificationModalClose = (open: boolean) => {
    setShowNotificationModal(open);
  };

  // Connect to API polling for real-time updates
  useAgendaUpdates(currentUser?.barbershopId || "", handleNewAppointment);

  const sortedAppointments = [...myAppointments].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const getStatusBadge = (status: AppointmentStatus) => {
    switch (status) {
      case 'pending': return <Badge variant="outline" className="border-yellow-500/50 text-yellow-500 bg-yellow-500/10">Pendente</Badge>;
      case 'confirmed': return <Badge variant="outline" className="border-green-500/50 text-green-500 bg-green-500/10">Confirmado</Badge>;
      case 'completed': return <Badge variant="outline" className="border-blue-500/50 text-blue-500 bg-blue-500/10">Concluído</Badge>;
      case 'cancelled': return <Badge variant="outline" className="border-red-500/50 text-red-500 bg-red-500/10">Cancelado</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  const handleStatusChange = async (id: string, status: AppointmentStatus) => {
    console.log(`🎯 Clicou em botão: ID=${id}, novo status=${status}`);
    await updateAppointmentStatus(id, status);
    
    // Sync with API after 300ms to get fresh list
    setTimeout(() => {
      if (currentUser?.barbershopId) {
        syncAppointmentsFromAPI(currentUser.barbershopId);
      }
    }, 300);
  };

  const AppointmentRow = ({ app }: { app: any }) => {
    const appointmentServices = services.filter(s => app.serviceIds.includes(s.id));
    const serviceNames = appointmentServices.map(s => s.name).join(' + ') || 'Serviço removido';
    const date = parseISO(app.date);
    
    return (
      <TableRow key={app.id} className="border-white/5 hover:bg-white/5">
        <TableCell className="font-medium text-white">
          <div className="flex flex-col">
            <span>{format(date, "dd 'de' MMMM", { locale: ptBR })}</span>
            <span className="text-xs text-muted-foreground">{isToday(date) ? 'Hoje' : isTomorrow(date) ? 'Amanhã' : format(date, "EEEE", { locale: ptBR })}</span>
          </div>
        </TableCell>
        <TableCell className="text-lg font-bold font-heading">{format(date, "HH:mm")}</TableCell>
        <TableCell>
          <div className="flex flex-col">
            <span className="font-medium text-white">{serviceNames}</span>
            <span className="text-xs text-muted-foreground">R$ {app.price.toFixed(2)}</span>
          </div>
        </TableCell>
        <TableCell>{app.clientName || getClientNameById(app.clientId)}</TableCell>
        <TableCell>{getStatusBadge(app.status)}</TableCell>
        <TableCell className="text-right">
          <div className="flex gap-2 justify-end">
            {app.status === 'pending' && (
              <>
                <Button
                  onClick={() => handleStatusChange(app.id, 'confirmed')}
                  size="sm"
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  <Check className="h-4 w-4" />
                </Button>
                <Button
                  onClick={() => handleStatusChange(app.id, 'cancelled')}
                  size="sm"
                  variant="outline"
                  className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                >
                  <X className="h-4 w-4" />
                </Button>
              </>
            )}
            
            {app.status === 'confirmed' && (
              <>
                <Button
                  onClick={() => handleStatusChange(app.id, 'completed')}
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <CheckCircle2 className="h-4 w-4" />
                </Button>
                <Button
                  onClick={() => handleStatusChange(app.id, 'cancelled')}
                  size="sm"
                  variant="outline"
                  className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                >
                  <X className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        </TableCell>
      </TableRow>
    );
  };

  const pendingCount = myAppointments.filter(a => a.status === 'pending').length;

  return (
    <BarberLayout>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-white font-heading uppercase">Agenda</h2>
            <p className="text-muted-foreground">Gerencie seus agendamentos e atendimentos.</p>
          </div>
          
          <div className="flex items-center gap-6">
            {/* Auto-accept toggle for MY appointments (individual collaborator setting) */}
            {currentUser?.collaboratorId && (
              <div className="flex items-center gap-3 bg-card/50 border border-white/10 rounded-lg px-4 py-2">
                <Label htmlFor="my-auto-accept" className="text-sm text-muted-foreground whitespace-nowrap">
                  Aceitar automaticamente
                </Label>
                <Switch
                  id="my-auto-accept"
                  data-testid="switch-my-auto-accept"
                  checked={myAutoAccept}
                  onCheckedChange={handleMyAutoAcceptToggle}
                  disabled={isUpdatingAutoAccept}
                />
                <span className={`text-xs font-medium ${myAutoAccept ? 'text-green-400' : 'text-yellow-400'}`}>
                  {myAutoAccept ? 'ATIVO' : 'INATIVO'}
                </span>
              </div>
            )}
            
            {/* Notification Bell */}
            <button
              onClick={() => setShowNotificationModal(true)}
              className="flex flex-col items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
            >
              <div className={`relative ${showNotificationPulse ? 'animate-pulse' : ''}`}>
                <Bell className="h-8 w-8 text-yellow-500" strokeWidth={2} />
                {pendingCount > 0 && (
                  <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white animate-pulse">
                    {pendingCount}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">Notificações</p>
            </button>
          </div>
        </div>

        <Tabs defaultValue="upcoming" className="space-y-4">
          <TabsList className="bg-card/50 border border-white/5">
            <TabsTrigger value="upcoming">Próximos</TabsTrigger>
            <TabsTrigger value="pending" className="gap-2">
              Pendentes
              {pendingCount > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-yellow-500/20 text-xs font-bold text-yellow-500">
                  {pendingCount}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="history">Histórico</TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming">
            <Card className="bg-card/50 border-white/5">
              <CardHeader>
                <CardTitle>Próximos Agendamentos</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/5 hover:bg-transparent">
                      <TableHead>Data</TableHead>
                      <TableHead>Horário</TableHead>
                      <TableHead>Serviço</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedAppointments
                      .filter(app => {
                        const date = parseISO(app.date);
                        // Show if future OR if it's today (even if time passed)
                        const isRelevant = !isPast(date) || isToday(date);
                        return isRelevant && app.status !== 'cancelled';
                      })
                      .map(app => <AppointmentRow key={app.id} app={app} />)
                    }
                    {sortedAppointments.filter(app => {
                        const date = parseISO(app.date);
                        const isRelevant = !isPast(date) || isToday(date);
                        return isRelevant && app.status !== 'cancelled';
                      }).length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                          Nenhum agendamento futuro encontrado.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pending">
            <Card className="bg-card/50 border-white/5">
              <CardHeader>
                <CardTitle>Aguardando Confirmação</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/5 hover:bg-transparent">
                      <TableHead>Data</TableHead>
                      <TableHead>Horário</TableHead>
                      <TableHead>Serviço</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedAppointments
                      .filter(app => app.status === 'pending')
                      .map(app => <AppointmentRow key={app.id} app={app} />)
                    }
                    {sortedAppointments.filter(app => app.status === 'pending').length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                          Nenhum agendamento pendente.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history">
            <Card className="bg-card/50 border-white/5">
              <CardHeader>
                <CardTitle>Histórico Completo</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/5 hover:bg-transparent">
                      <TableHead>Data</TableHead>
                      <TableHead>Horário</TableHead>
                      <TableHead>Serviço</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedAppointments
                      .filter(app => isPast(parseISO(app.date)) || app.status === 'completed' || app.status === 'cancelled')
                      .map(app => <AppointmentRow key={app.id} app={app} />)
                    }
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Notification Modal - All Pending Appointments */}
        <Dialog open={showNotificationModal} onOpenChange={handleNotificationModalClose}>
          <DialogContent className="bg-card border-white/10 max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl text-white">🔔 NOTIFICAÇÕES</DialogTitle>
              <DialogDescription className="text-base text-muted-foreground">
                {pendingCount > 0 ? `Você tem ${pendingCount} agendamento(s) pendente(s)` : 'Nenhuma notificação pendente'}
              </DialogDescription>
            </DialogHeader>
            
            {pendingCount > 0 ? (
              <div className="space-y-3 py-4">
                {sortedAppointments
                  .filter(app => app.status === 'pending' && newNotificationAppointments.includes(app.id))
                  .map((app) => (
                    <div key={app.id} className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 space-y-3">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs text-muted-foreground">Cliente</p>
                          <p className="text-lg font-bold text-white">{app.clientName || getClientNameById(app.clientId)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Serviço</p>
                          <p className="text-lg font-semibold text-white">
                            {services
                              .filter(s => app.serviceIds.includes(s.id))
                              .map(s => s.name)
                              .join(' + ')}
                          </p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <p className="text-xs text-muted-foreground">Data</p>
                          <p className="text-sm font-semibold text-white">
                            {format(parseISO(app.date), "dd/MM", { locale: ptBR })}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Horário</p>
                          <p className="text-sm font-bold text-yellow-400">
                            {format(parseISO(app.date), "HH:mm")}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Valor</p>
                          <p className="text-sm font-bold text-green-400">R$ {app.price.toFixed(2)}</p>
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2">
                        <Button
                          onClick={() => {
                            handleStatusChange(app.id, 'confirmed');
                          }}
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white text-sm"
                        >
                          <Check className="mr-1 h-4 w-4" /> Confirmar
                        </Button>
                        <Button
                          onClick={() => {
                            handleStatusChange(app.id, 'cancelled');
                          }}
                          variant="outline"
                          className="flex-1 border-red-500/30 text-red-400 hover:bg-red-500/10 text-sm"
                        >
                          <X className="mr-1 h-4 w-4" /> Recusar
                        </Button>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <div className="py-8 text-center">
                <p className="text-muted-foreground">Nenhum agendamento pendente! 🎉</p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4 border-t border-white/5">
              <Button
                onClick={() => setShowNotificationModal(false)}
                className="bg-white/10 hover:bg-white/20"
              >
                Fechar
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </BarberLayout>
  );
}
