import { useEffect, useState, useRef } from "react";
import { useStore } from "@/lib/store";
import BarberLayout from "@/components/layout/BarberLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Users, Plus, Trash2, Edit, Phone, Mail, Percent, Link, Copy, Eye, DollarSign, TrendingUp, ArrowRightLeft, Camera, Upload, Loader2, CheckCircle } from "lucide-react";
import { Switch } from "@/components/ui/switch";

interface Collaborator {
  id: string;
  barbershopId: string;
  name: string;
  slug: string;
  phone: string;
  email: string;
  commissionPercent: number;
  active: boolean;
  isOwner?: boolean;
  avatarUrl?: string;
  autoAcceptAppointments?: boolean;
}

interface RevenueData {
  revenue: number;
  commission: number;
  toTransfer: number;
  appointmentsCount: number;
}

interface CollaboratorSummary {
  collaboratorId: string;
  collaboratorName: string;
  isOwner: boolean;
  commissionPercent: number;
  revenue: number;
  commission: number;
  toTransfer: number;
  appointmentsCount: number;
}

export default function BarberCollaborators() {
  const { currentUser } = useStore();
  const { toast } = useToast();
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [summaryData, setSummaryData] = useState<CollaboratorSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCollaborator, setEditingCollaborator] = useState<Collaborator | null>(null);
  const [revenueDialogOpen, setRevenueDialogOpen] = useState(false);
  const [selectedCollaborator, setSelectedCollaborator] = useState<Collaborator | null>(null);
  const [revenueData, setRevenueData] = useState<RevenueData | null>(null);
  
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    phone: "",
    email: "",
    password: "",
    commissionPercent: 50,
    avatarUrl: "",
    autoAcceptAppointments: false
  });
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploading(true);
    try {
      const formDataUpload = new FormData();
      formDataUpload.append("avatar", file);
      
      const res = await fetch("/api/upload/avatar", {
        method: "POST",
        body: formDataUpload
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "Erro ao fazer upload");
      }
      
      setFormData(prev => ({ ...prev, avatarUrl: data.avatarUrl }));
      toast({
        title: "Foto enviada!",
        description: "A foto foi carregada com sucesso."
      });
    } catch (err: any) {
      toast({
        title: "Erro",
        description: err.message || "Erro ao fazer upload da foto",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  const isOwner = currentUser?.role === 'barber';

  const fetchCollaborators = async () => {
    if (!currentUser?.barbershopId) return;
    
    try {
      const [collabRes, summaryRes] = await Promise.all([
        fetch(`/api/collaborators?barbershopId=${currentUser.barbershopId}`),
        fetch(`/api/collaborators/summary?barbershopId=${currentUser.barbershopId}`)
      ]);
      
      const collabData = await collabRes.json();
      const summaryDataRes = await summaryRes.json();
      
      let allCollaborators = collabData.collaborators || [];
      let allSummary = summaryDataRes.summary || [];
      
      // If user is a collaborator (not owner), only show their own data
      if (!isOwner && currentUser.collaboratorId) {
        allCollaborators = allCollaborators.filter((c: Collaborator) => c.id === currentUser.collaboratorId);
        allSummary = allSummary.filter((s: CollaboratorSummary) => s.collaboratorId === currentUser.collaboratorId);
      }
      
      setCollaborators(allCollaborators);
      setSummaryData(allSummary);
    } catch (err) {
      console.error("Error fetching collaborators:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCollaborators();
  }, [currentUser?.barbershopId]);

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  };

  const handleNameChange = (name: string) => {
    setFormData({
      ...formData,
      name,
      slug: editingCollaborator ? formData.slug : generateSlug(name)
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!currentUser?.barbershopId) return;
    
    try {
      const url = editingCollaborator 
        ? `/api/collaborators/${editingCollaborator.id}`
        : "/api/collaborators";
      
      const method = editingCollaborator ? "PUT" : "POST";
      
      // Only send password if it's a new collaborator or if password was explicitly changed
      const dataToSend = {
        barbershopId: currentUser.barbershopId,
        ...formData,
        // Don't send password on edit unless user typed a new one
        password: editingCollaborator && !formData.password ? undefined : formData.password
      };
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dataToSend)
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        toast({
          title: "Erro",
          description: data.error || "Erro ao salvar colaborador",
          variant: "destructive"
        });
        return;
      }
      
      toast({
        title: "Sucesso",
        description: editingCollaborator ? "Colaborador atualizado!" : "Colaborador criado!"
      });
      
      setDialogOpen(false);
      setEditingCollaborator(null);
      setFormData({ name: "", slug: "", phone: "", email: "", password: "", commissionPercent: 50, avatarUrl: "", autoAcceptAppointments: false });
      fetchCollaborators();
    } catch (err) {
      toast({
        title: "Erro",
        description: "Erro ao salvar colaborador",
        variant: "destructive"
      });
    }
  };

  const handleEdit = (collaborator: Collaborator) => {
    setEditingCollaborator(collaborator);
    setFormData({
      name: collaborator.name,
      slug: collaborator.slug,
      phone: collaborator.phone || "",
      email: collaborator.email || "",
      password: "",
      commissionPercent: collaborator.commissionPercent || 50,
      avatarUrl: collaborator.avatarUrl || "",
      autoAcceptAppointments: collaborator.autoAcceptAppointments || false
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!currentUser?.barbershopId) return;
    
    if (!confirm("Tem certeza que deseja remover este colaborador?")) return;
    
    try {
      const res = await fetch(`/api/collaborators/${id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ barbershopId: currentUser.barbershopId })
      });
      
      if (res.ok) {
        toast({
          title: "Sucesso",
          description: "Colaborador removido!"
        });
        fetchCollaborators();
      }
    } catch (err) {
      toast({
        title: "Erro",
        description: "Erro ao remover colaborador",
        variant: "destructive"
      });
    }
  };

  const copyLink = (slug: string) => {
    const link = `${window.location.origin}/agendar/${slug}`;
    navigator.clipboard.writeText(link);
    toast({
      title: "Link copiado!",
      description: "Link de agendamento copiado para a área de transferência"
    });
  };

  const openNewDialog = () => {
    setEditingCollaborator(null);
    setFormData({ name: "", slug: "", phone: "", email: "", password: "", commissionPercent: 50, avatarUrl: "", autoAcceptAppointments: false });
    setDialogOpen(true);
  };

  const handleViewRevenue = (collaborator: Collaborator) => {
    const summary = summaryData.find(s => s.collaboratorId === collaborator.id);
    
    if (summary) {
      setRevenueData({
        revenue: summary.revenue,
        commission: summary.commission,
        toTransfer: summary.toTransfer,
        appointmentsCount: summary.appointmentsCount
      });
    } else {
      setRevenueData({
        revenue: 0,
        commission: 0,
        toTransfer: 0,
        appointmentsCount: 0
      });
    }
    setSelectedCollaborator(collaborator);
    setRevenueDialogOpen(true);
  };

  return (
    <BarberLayout>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-white font-heading uppercase">
              {isOwner ? "Colaboradores" : "Meu Perfil"}
            </h2>
            <p className="text-muted-foreground">
              {isOwner ? "Gerencie os barbeiros da sua equipe." : "Gerencie seus dados e veja seu desempenho."}
            </p>
          </div>
          
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            {isOwner && (
              <DialogTrigger asChild>
                <Button onClick={openNewDialog} className="bg-primary text-primary-foreground" data-testid="button-add-collaborator">
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar Colaborador
                </Button>
              </DialogTrigger>
            )}
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>
                  {editingCollaborator ? "Editar Colaborador" : "Novo Colaborador"}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="Nome do colaborador"
                    required
                    data-testid="input-collaborator-name"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="slug">Link de agendamento</Label>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">/agendar/</span>
                    <Input
                      id="slug"
                      value={formData.slug}
                      onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                      placeholder="nome-do-barbeiro"
                      required
                      data-testid="input-collaborator-slug"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="phone">Telefone</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="(11) 99999-9999"
                    data-testid="input-collaborator-phone"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="email@exemplo.com"
                    required
                    data-testid="input-collaborator-email"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="password">{editingCollaborator ? "Nova Senha (deixe em branco para manter)" : "Senha de Acesso"}</Label>
                  <Input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="••••••••"
                    required={!editingCollaborator}
                    data-testid="input-collaborator-password"
                  />
                  <p className="text-xs text-muted-foreground">
                    Senha para o colaborador acessar o painel
                  </p>
                </div>
                
                {isOwner && (
                  <div className="space-y-2">
                    <Label htmlFor="commission">Comissão (%)</Label>
                    <Input
                      id="commission"
                      type="number"
                      min="0"
                      max="100"
                      value={formData.commissionPercent}
                      onChange={(e) => setFormData({ ...formData, commissionPercent: parseInt(e.target.value) || 0 })}
                      data-testid="input-collaborator-commission"
                    />
                    <p className="text-xs text-muted-foreground">
                      Porcentagem que o colaborador recebe de cada serviço
                    </p>
                  </div>
                )}
                
                <div className="space-y-2">
                  <Label>Foto do Profissional</Label>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-16 w-16 border-2 border-primary/30">
                      <AvatarImage src={formData.avatarUrl} alt={formData.name} />
                      <AvatarFallback className="bg-primary/20 text-primary">
                        {formData.name ? formData.name.charAt(0).toUpperCase() : <Camera className="h-6 w-6" />}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 space-y-2">
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileUpload}
                        accept="image/jpeg,image/png,image/gif,image/webp"
                        className="hidden"
                        data-testid="input-collaborator-avatar-file"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        className="w-full"
                        data-testid="button-upload-avatar"
                      >
                        {uploading ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Enviando...
                          </>
                        ) : (
                          <>
                            <Upload className="h-4 w-4 mr-2" />
                            {formData.avatarUrl ? "Trocar Foto" : "Escolher Foto"}
                          </>
                        )}
                      </Button>
                      <p className="text-xs text-muted-foreground">
                        JPG, PNG, GIF ou WebP (máx. 5MB)
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center justify-between rounded-lg border border-white/10 p-4">
                  <div className="space-y-0.5">
                    <Label htmlFor="autoAccept" className="text-base">Aceitar Agendamentos Automaticamente</Label>
                    <p className="text-xs text-muted-foreground">
                      Quando ativado, novos agendamentos serão confirmados automaticamente
                    </p>
                  </div>
                  <Switch
                    id="autoAccept"
                    checked={formData.autoAcceptAppointments}
                    onCheckedChange={(checked) => setFormData({ ...formData, autoAcceptAppointments: checked })}
                    data-testid="switch-auto-accept"
                  />
                </div>
                
                <div className="flex gap-2 pt-4">
                  <Button type="submit" className="flex-1" data-testid="button-save-collaborator">
                    {editingCollaborator ? "Salvar" : "Criar"}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancelar
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Carregando...</p>
          </div>
        ) : collaborators.length === 0 ? (
          <Card className="bg-card/50 border-white/5">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Users className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">Nenhum colaborador</h3>
              <p className="text-muted-foreground text-center mb-4">
                Adicione barbeiros à sua equipe para gerenciar agendamentos e comissões.
              </p>
              <Button onClick={openNewDialog} data-testid="button-add-first-collaborator">
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Primeiro Colaborador
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {collaborators.map((collaborator) => (
              <Card key={collaborator.id} className="bg-card/50 border-white/5" data-testid={`card-collaborator-${collaborator.id}`}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={collaborator.avatarUrl} alt={collaborator.name} />
                        <AvatarFallback className="bg-primary/20 text-primary font-semibold">
                          {collaborator.name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle className="text-lg text-white">{collaborator.name}</CardTitle>
                        {collaborator.isOwner && (
                          <span className="text-xs text-primary">Proprietário</span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleViewRevenue(collaborator)}
                        className="text-primary hover:text-primary"
                        title="Ver faturamento"
                        data-testid={`button-view-revenue-${collaborator.id}`}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(collaborator)}
                        data-testid={`button-edit-collaborator-${collaborator.id}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      {isOwner && !collaborator.isOwner && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(collaborator.id)}
                          className="text-destructive hover:text-destructive"
                          data-testid={`button-delete-collaborator-${collaborator.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {collaborator.phone && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Phone className="h-4 w-4" />
                      {collaborator.phone}
                    </div>
                  )}
                  {collaborator.email && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      {collaborator.email}
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm">
                    <Percent className="h-4 w-4 text-primary" />
                    <span className="text-primary font-semibold">{collaborator.commissionPercent}% comissão</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle className={`h-4 w-4 ${collaborator.autoAcceptAppointments ? 'text-green-500' : 'text-muted-foreground'}`} />
                    <span className={collaborator.autoAcceptAppointments ? 'text-green-500' : 'text-muted-foreground'}>
                      {collaborator.autoAcceptAppointments ? 'Aceita automaticamente' : 'Confirmação manual'}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-white/10">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Link className="h-4 w-4" />
                        <span>/agendar/{collaborator.slug}</span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyLink(collaborator.slug)}
                        data-testid={`button-copy-link-${collaborator.id}`}
                      >
                        <Copy className="h-3 w-3 mr-1" />
                        Copiar
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Revenue Dialog */}
        <Dialog open={revenueDialogOpen} onOpenChange={setRevenueDialogOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5 text-primary" />
                Faturamento de {selectedCollaborator?.name}
              </DialogTitle>
            </DialogHeader>
            {revenueData && (
              <div className="space-y-4">
                <div className="grid gap-3">
                  <div className="flex items-center justify-between p-3 bg-green-500/10 rounded-lg border border-green-500/20">
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-5 w-5 text-green-500" />
                      <span className="text-sm text-muted-foreground">Faturamento Total</span>
                    </div>
                    <span className="text-lg font-bold text-green-500" data-testid="text-total-revenue">
                      R$ {revenueData.revenue.toFixed(2)}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-primary/10 rounded-lg border border-primary/20">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-primary" />
                      <span className="text-sm text-muted-foreground">
                        Comissão ({selectedCollaborator?.commissionPercent}%)
                      </span>
                    </div>
                    <span className="text-lg font-bold text-primary" data-testid="text-commission">
                      R$ {revenueData.commission.toFixed(2)}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
                    <div className="flex items-center gap-2">
                      <ArrowRightLeft className="h-5 w-5 text-blue-500" />
                      <span className="text-sm text-muted-foreground">Repasse ao Dono</span>
                    </div>
                    <span className="text-lg font-bold text-blue-500" data-testid="text-transfer">
                      R$ {revenueData.toTransfer.toFixed(2)}
                    </span>
                  </div>
                </div>
                
                <div className="text-center text-sm text-muted-foreground pt-2 border-t border-white/10">
                  Total de {revenueData.appointmentsCount} atendimentos concluídos
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </BarberLayout>
  );
}
