import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import BarberLayout from "@/components/layout/BarberLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, parseISO, getMonth, getDaysInMonth, addMonths, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { DollarSign, Users, CalendarCheck, TrendingUp, Wallet, Calendar, ChevronLeft, ChevronRight } from "lucide-react";

export default function BarberDashboard() {
  const { appointments, expenses, services, getClientNameById, currentUser, syncExpensesFromAPI } = useStore();
  const [dateStart, setDateStart] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [dateEnd, setDateEnd] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  const [isFiltered, setIsFiltered] = useState(false);
  const [showStartCalendar, setShowStartCalendar] = useState(false);
  const [showEndCalendar, setShowEndCalendar] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(new Date());

  // Calendário simples
  const generateCalendarDays = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const daysInMonth_ = getDaysInMonth(date);
    const firstDay = new Date(year, month, 1).getDay();
    
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth_; i++) days.push(i);
    return days;
  };

  // Sync expenses from API on mount and auto-refresh every 30 seconds
  useEffect(() => {
    if (currentUser?.barbershopId) {
      syncExpensesFromAPI(currentUser.barbershopId);
    }
    
    const interval = setInterval(() => {
      if (currentUser?.barbershopId) {
        syncExpensesFromAPI(currentUser.barbershopId);
      }
    }, 30000);
    
    return () => clearInterval(interval);
  }, [currentUser?.barbershopId, syncExpensesFromAPI]);

  // --- Stats Calculation ---
  const today = new Date();
  let currentMonthStart = startOfMonth(today);
  let currentMonthEnd = endOfMonth(today);
  
  // Use filtered dates if user applied filter
  if (isFiltered) {
    currentMonthStart = parseISO(dateStart);
    currentMonthEnd = parseISO(dateEnd);
  }

  // Filter appointments by user type:
  // - Collaborator: already filtered by sync (only their appointments)
  // - Owner (barber): show only appointments without collaboratorId (done by owner directly)
  const isCollaborator = currentUser?.collaboratorId != null;
  const myAppointments = isCollaborator 
    ? appointments // Already filtered by API
    : appointments.filter(a => a.collaboratorId === null || a.collaboratorId === undefined); // Owner: only appointments without collaborator

  const monthlyAppointments = myAppointments.filter(a => {
    const date = parseISO(a.date);
    return date >= currentMonthStart && date <= currentMonthEnd && a.status === 'completed';
  });

  const monthlyRevenue = monthlyAppointments.reduce((sum, app) => sum + app.price, 0);
  
  const monthlyExpenses = (expenses || []).filter(e => {
    // Se for YYYY-MM-DD (string sem timezone), criar date local
    let date: Date;
    if (typeof e.date === 'string' && !e.date.includes('T')) {
      const [year, month, day] = e.date.split('-');
      date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    } else {
      date = parseISO(e.date);
    }
    return date >= currentMonthStart && date <= currentMonthEnd;
  }).reduce((sum, e) => sum + e.amount, 0);

  const monthlyProfit = monthlyRevenue - monthlyExpenses;

  const todayAppointments = myAppointments.filter(a => 
    isSameDay(parseISO(a.date), today) && a.status !== 'cancelled'
  );

  const todayRevenue = myAppointments
    .filter(a => isSameDay(parseISO(a.date), today) && a.status === 'completed')
    .reduce((sum, a) => sum + a.price, 0);

  // --- Chart Data Preparation ---
  const daysInMonth = eachDayOfInterval({ start: currentMonthStart, end: currentMonthEnd });
  
  const chartData = daysInMonth.map(day => {
    const dayApps = myAppointments.filter(a => 
      isSameDay(parseISO(a.date), day) && a.status === 'completed'
    );
    const dayRevenue = dayApps.reduce((sum, a) => sum + a.price, 0);
    return {
      name: format(day, 'dd', { locale: ptBR }),
      revenue: dayRevenue,
    };
  });

  return (
    <BarberLayout>
      <div className="space-y-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-white font-heading uppercase">Dashboard</h2>
          <p className="text-muted-foreground">Visão geral do desempenho da sua barbearia este mês.</p>
        </div>

        {/* Filter by Period */}
        <Card className="bg-card/50 border-white/5">
          <CardHeader>
            <CardTitle>Filtrar por Período</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2 relative">
                <Label htmlFor="date-start">Data Início</Label>
                <Button
                  type="button"
                  variant="outline"
                  className="justify-start text-left font-normal bg-white/5 border-white/10 hover:bg-white/10"
                  onClick={() => setShowStartCalendar(!showStartCalendar)}
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  {format(new Date(dateStart + 'T00:00:00'), 'dd/MM/yyyy')}
                </Button>
                {showStartCalendar && (
                  <div className="absolute top-full left-0 mt-2 p-3 bg-card border border-white/10 rounded-lg z-50 space-y-3">
                    <div className="flex items-center justify-between">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setCalendarMonth(subMonths(calendarMonth, 1))}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <h3 className="font-semibold text-sm">
                        {format(calendarMonth, 'MMMM yyyy', { locale: ptBR })}
                      </h3>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setCalendarMonth(addMonths(calendarMonth, 1))}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="space-y-2">
                      <div className="grid grid-cols-7 gap-2 text-center">
                        {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab'].map(day => (
                          <div key={day} className="text-xs font-medium text-white/50 h-8 flex items-center justify-center">
                            {day}
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-7 gap-2 text-center">
                        {generateCalendarDays(calendarMonth).map((day, idx) => {
                          if (day === null) return <div key={`empty-${idx}`} />;
                          const dateStr = format(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day), 'yyyy-MM-dd');
                          const isSelected = dateStr === dateStart;
                          return (
                            <button
                              type="button"
                              key={day}
                              onClick={() => {
                                setDateStart(dateStr);
                                setShowStartCalendar(false);
                              }}
                              className={`p-2 h-8 rounded text-sm font-medium transition-colors flex items-center justify-center ${
                                isSelected ? 'bg-primary text-white' : 'hover:bg-white/10 text-white'
                              }`}
                            >
                              {day}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="grid gap-2 relative">
                <Label htmlFor="date-end">Data Fim</Label>
                <Button
                  type="button"
                  variant="outline"
                  className="justify-start text-left font-normal bg-white/5 border-white/10 hover:bg-white/10"
                  onClick={() => setShowEndCalendar(!showEndCalendar)}
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  {format(new Date(dateEnd + 'T00:00:00'), 'dd/MM/yyyy')}
                </Button>
                {showEndCalendar && (
                  <div className="absolute top-full left-0 mt-2 p-3 bg-card border border-white/10 rounded-lg z-50 space-y-3">
                    <div className="flex items-center justify-between">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setCalendarMonth(subMonths(calendarMonth, 1))}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <h3 className="font-semibold text-sm">
                        {format(calendarMonth, 'MMMM yyyy', { locale: ptBR })}
                      </h3>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setCalendarMonth(addMonths(calendarMonth, 1))}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="space-y-2">
                      <div className="grid grid-cols-7 gap-2 text-center">
                        {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab'].map(day => (
                          <div key={day} className="text-xs font-medium text-white/50 h-8 flex items-center justify-center">
                            {day}
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-7 gap-2 text-center">
                        {generateCalendarDays(calendarMonth).map((day, idx) => {
                          if (day === null) return <div key={`empty-${idx}`} />;
                          const dateStr = format(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day), 'yyyy-MM-dd');
                          const isSelected = dateStr === dateEnd;
                          return (
                            <button
                              type="button"
                              key={day}
                              onClick={() => {
                                setDateEnd(dateStr);
                                setShowEndCalendar(false);
                              }}
                              className={`p-2 h-8 rounded text-sm font-medium transition-colors flex items-center justify-center ${
                                isSelected ? 'bg-primary text-white' : 'hover:bg-white/10 text-white'
                              }`}
                            >
                              {day}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={() => setIsFiltered(true)}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Filtrar
              </Button>
              <Button 
                onClick={() => {
                  setIsFiltered(false);
                  setDateStart(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
                  setDateEnd(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
                }}
                variant="outline"
                className="border-white/10"
              >
                Limpar
              </Button>
            </div>
            {isFiltered && (
              <p className="text-sm text-primary">
                Período filtrado: {format(parseISO(dateStart), 'dd/MM/yyyy')} a {format(parseISO(dateEnd), 'dd/MM/yyyy')}
              </p>
            )}
          </CardContent>
        </Card>

        {/* KPI Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-card/50 border-white/5 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Faturamento Mensal</CardTitle>
              <DollarSign className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">R$ {monthlyRevenue.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">
                +20.1% em relação ao mês passado
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card/50 border-white/5 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Atendimentos</CardTitle>
              <Users className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{monthlyAppointments.length}</div>
              <p className="text-xs text-muted-foreground">
                Concluídos este mês
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card/50 border-white/5 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Despesas</CardTitle>
              <Wallet className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">R$ {monthlyExpenses.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">
                Gastos operacionais
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-primary/20 to-background border-primary/20">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-primary">Lucro Líquido</CardTitle>
              <TrendingUp className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">R$ {monthlyProfit.toFixed(2)}</div>
              <p className="text-xs text-primary/70">
                Faturamento - Despesas
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          {/* Main Chart */}
          <Card className="col-span-4 border-white/5 bg-card/50">
            <CardHeader>
              <CardTitle>Faturamento Diário</CardTitle>
            </CardHeader>
            <CardContent className="pl-2">
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                    <XAxis 
                      dataKey="name" 
                      stroke="#888888" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false} 
                    />
                    <YAxis 
                      stroke="#888888" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false} 
                      tickFormatter={(value) => `R$${value}`} 
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#09090b', borderColor: '#333' }}
                      itemStyle={{ color: '#fff' }}
                      cursor={{fill: 'rgba(255,255,255,0.05)'}}
                    />
                    <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Upcoming Appointments */}
          <Card className="col-span-3 border-white/5 bg-card/50">
            <CardHeader>
              <CardTitle>Agenda de Hoje</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {todayAppointments.length === 0 ? (
                  <p className="text-muted-foreground text-sm">Nenhum agendamento para hoje.</p>
                ) : (
                  todayAppointments.map((app, i) => {
                    const appointmentServices = services.filter(s => app.serviceIds.includes(s.id));
                    const serviceNames = appointmentServices.map(s => s.name).join(' + ') || 'Serviço';
                    return (
                      <div key={i} className="flex items-center justify-between border-l-2 border-primary pl-4">
                        <div className="space-y-1">
                          <p className="text-sm font-medium leading-none text-white">
                            {format(parseISO(app.date), 'HH:mm')} - {serviceNames}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {getClientNameById(app.clientId)} • {format(parseISO(app.date), "dd 'de' MMMM", { locale: ptBR })}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider ${
                            app.status === 'confirmed' ? 'bg-green-500/20 text-green-500' : 
                            app.status === 'completed' ? 'bg-blue-500/20 text-blue-500' :
                            'bg-yellow-500/20 text-yellow-500'
                          }`}>
                            {app.status === 'pending' ? 'Pendente' : 
                             app.status === 'confirmed' ? 'Confirmado' : 
                             app.status === 'completed' ? 'Concluído' : 'Cancelado'}
                          </span>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </BarberLayout>
  );
}
