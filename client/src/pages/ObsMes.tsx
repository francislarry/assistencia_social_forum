import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, Trash2, MessageSquare, Calendar } from "lucide-react";
import { toast } from "sonner";

function formatDate(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
}

export default function ObsMes() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [titulo, setTitulo] = useState("");
  const [texto, setTexto] = useState("");
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: obs, isLoading } = trpc.notasMes.list.useQuery();
  const create = trpc.notasMes.create.useMutation({
    onSuccess: () => {
      utils.notasMes.list.invalidate();
      setTitulo(""); setTexto("");
      toast.success("Observação adicionada!");
    },
    onError: () => toast.error("Erro ao salvar observação."),
  });
  const remove = trpc.notasMes.delete.useMutation({
    onSuccess: () => { utils.notasMes.list.invalidate(); toast.success("Observação removida."); setDeleteId(null); },
    onError: () => toast.error("Erro ao remover observação."),
  });

  return (
    <div className="p-6 space-y-5 max-w-[900px]">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <MessageSquare className="w-6 h-6 text-primary" />
          Observações do Mês
        </h1>
        <p className="text-muted-foreground text-sm mt-0.5">
          Registro de observações e anotações mensais sobre as parcerias
        </p>
      </div>

      {/* Form */}
      {user?.role === "admin" && (
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Nova Observação</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              placeholder="Título da observação..."
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              className="text-sm"
            />
            <Textarea
              placeholder="Descreva a observação, anotação ou informação relevante do mês..."
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              className="min-h-[100px] text-sm"
            />
            <div className="flex justify-end">
              <Button
                onClick={() => create.mutate({ titulo: titulo || null, texto })}
                disabled={!texto.trim() || create.isPending}
                className="gap-2"
                size="sm"
              >
                <Plus className="w-3.5 h-3.5" /> Adicionar Observação
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* List */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 bg-muted rounded-lg animate-pulse" />
          ))}
        </div>
      ) : !obs?.length ? (
        <Card className="shadow-sm">
          <CardContent className="py-16 text-center">
            <MessageSquare className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">Nenhuma observação registrada ainda.</p>
            {user?.role === "admin" && <p className="text-xs text-muted-foreground mt-1">Use o formulário acima para adicionar a primeira.</p>}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {obs.map((o) => (
            <Card key={o.id} className="shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    {o.titulo && (
                      <h3 className="text-sm font-semibold text-foreground mb-1">{o.titulo}</h3>
                    )}
                    <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{o.texto}</p>
                    <div className="flex items-center gap-3 mt-3">
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        {formatDate(o.criadoEm)}
                      </span>
                      {o.autor && (
                        <Badge variant="secondary" className="text-xs">{o.autor}</Badge>
                      )}
                    </div>
                  </div>
                  {user?.role === "admin" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive shrink-0"
                      onClick={() => setDeleteId(o.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AlertDialog open={deleteId !== null} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover observação?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteId && remove.mutate({ id: deleteId })}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
