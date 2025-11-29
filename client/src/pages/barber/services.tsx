import { useState } from "react";
import { useStore } from "@/lib/store";
import BarberLayout from "@/components/layout/BarberLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function BarberServices() {
  const { services, addService, toggleService, deleteService } = useStore();
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);

  const [newService, setNewService] = useState({
    name: '',
    description: '',
    price: '',
    durationMinutes: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newService.name || !newService.price) return;

    addService({
      name: newService.name,
      description: newService.description,
      price: parseFloat(newService.price),
      durationMinutes: parseInt(newService.durationMinutes) || 30,
      active: true,
    });

    setIsAddOpen(false);
    setNewService({ name: '', description: '', price: '', durationMinutes: '' });
    toast({
      title: "Serviço criado",
      description: "O novo serviço já está disponível para agendamento.",
    });
  };

  const handleDelete = (id: string) => {
    if (confirm("Tem certeza que deseja excluir este serviço?")) {
      deleteService(id);
      toast({
        title: "Serviço excluído",
        variant: "destructive",
      });
    }
  };

  return (
    <BarberLayout>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-white font-heading uppercase">Serviços</h2>
            <p className="text-muted-foreground">Gerencie o catálogo de serviços da sua barbearia.</p>
          </div>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
                <Plus className="mr-2 h-4 w-4" /> Novo Serviço
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-white/10 text-white sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Adicionar Serviço</DialogTitle>
                <DialogDescription>
                  Crie um novo serviço para seus clientes agendarem.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit}>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="name">Nome do Serviço</Label>
                    <Input
                      id="name"
                      value={newService.name}
                      onChange={(e) => setNewService({...newService, name: e.target.value})}
                      className="bg-white/5 border-white/10"
                      required
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="price">Preço (R$)</Label>
                    <Input
                      id="price"
                      type="number"
                      value={newService.price}
                      onChange={(e) => setNewService({...newService, price: e.target.value})}
                      className="bg-white/5 border-white/10"
                      required
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="duration">Duração (minutos)</Label>
                    <Input
                      id="duration"
                      type="number"
                      value={newService.durationMinutes}
                      onChange={(e) => setNewService({...newService, durationMinutes: e.target.value})}
                      className="bg-white/5 border-white/10"
                      placeholder="30"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="description">Descrição</Label>
                    <Textarea
                      id="description"
                      value={newService.description}
                      onChange={(e) => setNewService({...newService, description: e.target.value})}
                      className="bg-white/5 border-white/10"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" className="bg-primary text-primary-foreground">Salvar Serviço</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <Card key={service.id} className={`border-white/5 transition-all ${service.active ? 'bg-card/50' : 'bg-card/20 opacity-70'}`}>
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-xl font-heading tracking-wide">{service.name}</CardTitle>
                  <Switch 
                    checked={service.active}
                    onCheckedChange={() => toggleService(service.id)}
                  />
                </div>
                <CardDescription className="text-primary font-bold text-lg">
                  R$ {service.price.toFixed(2)} <span className="text-muted-foreground text-sm font-normal">• {service.durationMinutes} min</span>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground min-h-[40px]">{service.description}</p>
                
                <div className="mt-4 flex justify-end gap-2">
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-white">
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => handleDelete(service.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </BarberLayout>
  );
}
