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
import { Plus, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";

export default function BarberExpenses() {
  const { expenses, addExpense, deleteExpense, currentUser, syncExpensesFromAPI } = useStore();
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [filterStart, setFilterStart] = useState('');
  const [filterEnd, setFilterEnd] = useState('');

  const [newExpense, setNewExpense] = useState({
    name: '',
    amount: '',
    category: '',
    date: new Date().toISOString().split('T')[0],
  });

  // Quando o dialog abre, atualizar a data para hoje
  useEffect(() => {
    if (isAddOpen) {
      setNewExpense(prev => ({
        ...prev,
        date: new Date().toISOString().split('T')[0],
      }));
    }
  }, [isAddOpen]);

  // Sync expenses from API on mount and auto-refresh every 5 seconds
  useEffect(() => {
    if (currentUser?.barbershopId) {
      syncExpensesFromAPI(currentUser.barbershopId);
    }
    
    const interval = setInterval(() => {
      if (currentUser?.barbershopId) {
        syncExpensesFromAPI(currentUser.barbershopId);
      }
    }, 5000);
    
    return () => clearInterval(interval);
  }, [currentUser?.barbershopId, syncExpensesFromAPI]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpense.name || !newExpense.amount) return;

    addExpense({
      name: newExpense.name,
      amount: parseFloat(newExpense.amount),
      category: newExpense.category || 'Geral',
      date: new Date(newExpense.date).toISOString(),
    });

    setIsAddOpen(false);
    setNewExpense({ name: '', amount: '', category: '', date: new Date().toISOString().split('T')[0] });
    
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
    if (!filterStart && !filterEnd) return true;
    
    const expenseDate = e.date.split('T')[0]; // formato YYYY-MM-DD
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
                    <Label htmlFor="date">Data</Label>
                    <Input
                      id="date"
                      type="date"
                      value={newExpense.date}
                      onChange={(e) => setNewExpense({...newExpense, date: e.target.value})}
                      className="bg-white/5 border-white/10"
                    />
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
          <CardHeader>
            <CardTitle>Filtrar por Período</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="filter-start">Data Início</Label>
                <Input
                  id="filter-start"
                  type="date"
                  value={filterStart}
                  onChange={(e) => setFilterStart(e.target.value)}
                  className="bg-white/5 border-white/10"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="filter-end">Data Fim</Label>
                <Input
                  id="filter-end"
                  type="date"
                  value={filterEnd}
                  onChange={(e) => setFilterEnd(e.target.value)}
                  className="bg-white/5 border-white/10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={() => {
                  setFilterStart('');
                  setFilterEnd('');
                }}
                variant="outline"
                className="border-white/10"
              >
                Limpar Filtro
              </Button>
            </div>
            {(filterStart || filterEnd) && (
              <p className="text-sm text-primary">
                Período filtrado: {filterStart ? format(parseISO(filterStart), 'dd/MM/yyyy') : 'Início'} a {filterEnd ? format(parseISO(filterEnd), 'dd/MM/yyyy') : 'Fim'}
              </p>
            )}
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
                    <TableCell>{format(parseISO(expense.date), 'dd/MM/yyyy')}</TableCell>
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
