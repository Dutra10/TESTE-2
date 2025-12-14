import { useState, useEffect } from "react";
import { useStore } from "@/lib/store";
import BarberLayout from "@/components/layout/BarberLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog";
import { Plus, Trash2, Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { format, parseISO, getDaysInMonth, startOfMonth, addMonths, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";

export default function BarberExpenses() {
  const { expenses, addExpense, deleteExpense, currentUser, syncExpensesFromAPI } = useStore();
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showFilterStartCal, setShowFilterStartCal] = useState(false);
  const [showFilterEndCal, setShowFilterEndCal] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [calendarFilterMonth, setCalendarFilterMonth] = useState(new Date());
  
  const today = format(new Date(), 'yyyy-MM-dd');
  const [filterStart, setFilterStart] = useState(today);
  const [filterEnd, setFilterEnd] = useState(today);

  const [newExpense, setNewExpense] = useState({
    name: '',
    amount: '',
    category: '',
    date: new Date().toISOString().split('T')[0],
  });

  // Calendário simples
  const generateCalendarDays = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const daysInMonth = getDaysInMonth(date);
    const firstDay = new Date(year, month, 1).getDay();
    
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);
    return days;
  };

  // Quando o dialog abre, atualizar a data para hoje e resetar calendário
  useEffect(() => {
    if (isAddOpen) {
      const todayStr = format(new Date(), 'yyyy-MM-dd');
      setNewExpense(prev => ({
        ...prev,
        date: todayStr,
      }));
      setShowCalendar(false);
      setCalendarMonth(new Date());
    }
  }, [isAddOpen]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpense.name || !newExpense.amount) return;

    // Armazenar apenas a data sem conversão de timezone
    addExpense({
      name: newExpense.name,
      amount: parseFloat(newExpense.amount),
      category: newExpense.category || 'Geral',
      date: newExpense.date, // YYYY-MM-DD
    });

    setIsAddOpen(false);
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    setNewExpense({ name: '', amount: '', category: '', date: todayStr });
    
    // Sincronizar imediatamente após adicionar
    setTimeout(() => {
      if (currentUser?.barbershopId) {
        syncExpensesFromAPI(currentUser.barbershopId);
      }
    }, 300);
    
    toast({
      title: "Despesa registrada",
      description: "O valor foi deduzido do cálculo de lucro.",
    });
  };

  const handleDelete = (id: string) => {
    if (confirm("Excluir esta despesa?")) {
      deleteExpense(id);
    }
  };

  // Filtrar despesas por período
  const filteredExpenses = expenses.filter(e => {
    // Extrair apenas a data (sem hora)
    const expenseDate = typeof e.date === 'string' 
      ? e.date.includes('T') ? e.date.split('T')[0] : e.date
      : format(parseISO(e.date), 'yyyy-MM-dd');
    if (filterStart && expenseDate < filterStart) return false;
    if (filterEnd && expenseDate > filterEnd) return false;
    return true;
  });

  const totalExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <BarberLayout>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-white font-heading uppercase">Despesas</h2>
            <p className="text-muted-foreground">Controle os gastos da barbearia.</p>
          </div>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button variant="destructive" className="hover:bg-red-600">
                <Plus className="mr-2 h-4 w-4" /> Nova Despesa
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-white/10 text-white sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Adicionar Despesa</DialogTitle>
                <DialogDescription>
                  Registre um pagamento ou custo operacional.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit}>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="name">Descrição</Label>
                    <Input
                      id="name"
                      value={newExpense.name}
                      onChange={(e) => setNewExpense({...newExpense, name: e.target.value})}
                      className="bg-white/5 border-white/10"
                      placeholder="Ex: Conta de Luz"
                      required
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="amount">Valor (R$)</Label>
                    <Input
                      id="amount"
                      type="number"
                      value={newExpense.amount}
                      onChange={(e) => setNewExpense({...newExpense, amount: e.target.value})}
                      className="bg-white/5 border-white/10"
                      required
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="category">Categoria</Label>
                    <Input
                      id="category"
                      value={newExpense.category}
                      onChange={(e) => setNewExpense({...newExpense, category: e.target.value})}
                      className="bg-white/5 border-white/10"
                      placeholder="Insumos, Contas, Aluguel..."
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Data</Label>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full justify-start text-left font-normal bg-white/5 border-white/10 hover:bg-white/10"
                      onClick={() => setShowCalendar(!showCalendar)}
                      data-testid="button-select-date"
                    >
                      <Calendar className="mr-2 h-4 w-4" />
                      {newExpense.date ? format(new Date(newExpense.date + 'T00:00:00'), 'dd/MM/yyyy') : 'Selecionar data'}
                    </Button>
                    
                    {showCalendar && (
                      <div className="absolute top-full left-0 mt-2 p-3 bg-card border border-white/10 rounded-lg z-50 space-y-3 w-80">
                        <div className="flex items-center justify-between px-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setCalendarMonth(subMonths(calendarMonth, 1))}
                            className="hover:bg-white/5"
                          >
                            <ChevronLeft className="h-5 w-5" />
                          </Button>
                          <h3 className="font-semibold text-sm uppercase tracking-wide">
                            {format(calendarMonth, 'MMMM yyyy', { locale: ptBR })}
                          </h3>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setCalendarMonth(addMonths(calendarMonth, 1))}
                            className="hover:bg-white/5"
                          >
                            <ChevronRight className="h-5 w-5" />
                          </Button>
                        </div>
                        
                        <div className="space-y-3">
                          <div className="grid grid-cols-7 gap-1 text-center px-2">
                            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab'].map(day => (
                              <div key={day} className="text-xs font-semibold text-white/60 h-8 flex items-center justify-center">
                                {day}
                              </div>
                            ))}
                          </div>
                          
                          <div className="grid grid-cols-7 gap-1 text-center px-2">
                            {generateCalendarDays(calendarMonth).map((day, idx) => {
                              if (day === null) {
                                return <div key={`empty-${idx}`} />;
                              }
                              const dateStr = format(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day), 'yyyy-MM-dd');
                              const isSelected = dateStr === newExpense.date;
                              const isPastDate = new Date(dateStr) > new Date();
                              
                              return (
                                <button
                                  type="button"
                                  key={day}
                                  onClick={() => {
                                    setNewExpense({...newExpense, date: dateStr});
                                    setShowCalendar(false);
                                  }}
                                  disabled={isPastDate}
                                  className={`h-9 rounded font-semibold text-sm transition-colors flex items-center justify-center ${
                                    isSelected
                                      ? 'bg-orange-500 text-white font-bold'
                                      : isPastDate
                                      ? 'text-white/20 cursor-not-allowed'
                                      : 'text-white hover:bg-white/10'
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
                <DialogFooter>
                  <Button type="submit" variant="destructive">Registrar Saída</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card className="bg-red-950/20 border-red-900/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-red-400">Total Despesas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-500">R$ {totalExpenses.toFixed(2)}</div>
            </CardContent>
          </Card>
        </div>

        {/* Filtro de Período */}
        <Card className="bg-card/50 border-white/5">
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="flex gap-4 items-center flex-wrap">
                <div className="relative">
                  <Label className="text-xs">De</Label>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-40 justify-start text-left font-normal bg-white/5 border-white/10 hover:bg-white/10 mt-1"
                    onClick={() => setShowFilterStartCal(!showFilterStartCal)}
                  >
                    <Calendar className="mr-2 h-4 w-4" />
                    {format(new Date(filterStart + 'T00:00:00'), 'dd/MM/yyyy')}
                  </Button>
                  {showFilterStartCal && (
                    <div className="absolute top-full left-0 mt-2 p-3 bg-card border border-white/10 rounded-lg z-50 space-y-3 w-80">
                      <div className="flex items-center justify-between px-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setCalendarFilterMonth(subMonths(calendarFilterMonth, 1))}
                          className="hover:bg-white/5"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </Button>
                        <h3 className="font-semibold text-sm uppercase tracking-wide">
                          {format(calendarFilterMonth, 'MMMM yyyy', { locale: ptBR })}
                        </h3>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setCalendarFilterMonth(addMonths(calendarFilterMonth, 1))}
                          className="hover:bg-white/5"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </Button>
                      </div>
                      <div className="space-y-3">
                        <div className="grid grid-cols-7 gap-1 text-center px-2">
                          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab'].map(day => (
                            <div key={day} className="text-xs font-semibold text-white/60 h-8 flex items-center justify-center">
                              {day}
                            </div>
                          ))}
                        </div>
                        <div className="grid grid-cols-7 gap-1 text-center px-2">
                          {generateCalendarDays(calendarFilterMonth).map((day, idx) => {
                            if (day === null) return <div key={`empty-${idx}`} />;
                            const dateStr = format(new Date(calendarFilterMonth.getFullYear(), calendarFilterMonth.getMonth(), day), 'yyyy-MM-dd');
                            const isSelected = dateStr === filterStart;
                            return (
                              <button
                                type="button"
                                key={day}
                                onClick={() => {
                                  setFilterStart(dateStr);
                                  setShowFilterStartCal(false);
                                }}
                                className={`h-9 rounded font-semibold text-sm transition-colors flex items-center justify-center ${
                                  isSelected ? 'bg-orange-500 text-white font-bold' : 'text-white hover:bg-white/10'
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
                
                <div className="relative">
                  <Label className="text-xs">Até</Label>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-40 justify-start text-left font-normal bg-white/5 border-white/10 hover:bg-white/10 mt-1"
                    onClick={() => setShowFilterEndCal(!showFilterEndCal)}
                  >
                    <Calendar className="mr-2 h-4 w-4" />
                    {format(new Date(filterEnd + 'T00:00:00'), 'dd/MM/yyyy')}
                  </Button>
                  {showFilterEndCal && (
                    <div className="absolute top-full left-0 mt-2 p-3 bg-card border border-white/10 rounded-lg z-50 space-y-3 w-80">
                      <div className="flex items-center justify-between px-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setCalendarFilterMonth(subMonths(calendarFilterMonth, 1))}
                          className="hover:bg-white/5"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </Button>
                        <h3 className="font-semibold text-sm uppercase tracking-wide">
                          {format(calendarFilterMonth, 'MMMM yyyy', { locale: ptBR })}
                        </h3>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setCalendarFilterMonth(addMonths(calendarFilterMonth, 1))}
                          className="hover:bg-white/5"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </Button>
                      </div>
                      <div className="space-y-3">
                        <div className="grid grid-cols-7 gap-1 text-center px-2">
                          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab'].map(day => (
                            <div key={day} className="text-xs font-semibold text-white/60 h-8 flex items-center justify-center">
                              {day}
                            </div>
                          ))}
                        </div>
                        <div className="grid grid-cols-7 gap-1 text-center px-2">
                          {generateCalendarDays(calendarFilterMonth).map((day, idx) => {
                            if (day === null) return <div key={`empty-${idx}`} />;
                            const dateStr = format(new Date(calendarFilterMonth.getFullYear(), calendarFilterMonth.getMonth(), day), 'yyyy-MM-dd');
                            const isSelected = dateStr === filterEnd;
                            return (
                              <button
                                type="button"
                                key={day}
                                onClick={() => {
                                  setFilterEnd(dateStr);
                                  setShowFilterEndCal(false);
                                }}
                                className={`h-9 rounded font-semibold text-sm transition-colors flex items-center justify-center ${
                                  isSelected ? 'bg-orange-500 text-white font-bold' : 'text-white hover:bg-white/10'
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
                
                <Button 
                  onClick={() => {
                    setFilterStart(today);
                    setFilterEnd(today);
                  }}
                  variant="outline"
                  className="border-white/10 mt-5"
                >
                  Hoje
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-white/5">
          <CardHeader>
            <CardTitle>Histórico de Despesas</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="border-white/5 hover:bg-transparent">
                  <TableHead>Data</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead className="text-right"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredExpenses.map((expense) => (
                  <TableRow key={expense.id} className="border-white/5 hover:bg-white/5">
                    <TableCell>
                      {(() => {
                        let dateStr = expense.date;
                        if (typeof dateStr === 'string') {
                          // Se for YYYY-MM-DD (string pura sem timezone)
                          if (!dateStr.includes('T')) {
                            const [year, month, day] = dateStr.split('-');
                            // Criar data SEM timezone (parse local)
                            return `${day}/${month}/${year}`;
                          } else {
                            // Se for ISO, usar parseISO
                            return format(parseISO(dateStr), 'dd/MM/yyyy', { locale: ptBR });
                          }
                        }
                        return 'Data inválida';
                      })()}
                    </TableCell>
                    <TableCell className="font-medium text-white">{expense.name}</TableCell>
                    <TableCell><Badge variant="secondary" className="bg-white/10 text-white/70">{expense.category}</Badge></TableCell>
                    <TableCell className="text-red-400 font-bold">- R$ {expense.amount.toFixed(2)}</TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => handleDelete(expense.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {expenses.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      Nenhuma despesa registrada.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </BarberLayout>
  );
}

import { Badge } from "@/components/ui/badge";
