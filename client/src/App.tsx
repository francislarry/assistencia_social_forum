import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import DashboardLayout from "./components/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Servicos from "./pages/Servicos";
import ServicoDetalhe from "./pages/ServicoDetalhe";
import ServicoForm from "./pages/ServicoForm";
import Gestores from "./pages/Gestores";
import Alertas from "./pages/Alertas";
import Importar from "./pages/Importar";
import ObsMes from "./pages/ObsMes";
import Usuarios from "@/pages/Usuarios";
import Contratos from "@/pages/Contratos";
import ContratoDetalhe from "@/pages/ContratoDetalhe";
import ContratosDashboard from "@/pages/ContratosDashboard";
import ImportarContratos from "@/pages/ImportarContratos";
import Comas from "@/pages/Comas";
import ComasDetalhe from "@/pages/ComasDetalhe";
import ComasDashboard from "@/pages/ComasDashboard";
import ImportarComas from "@/pages/ImportarComas";
import ComasManutencoes from "@/pages/ComasManutencoes";
import HistoricoImportacoes from "@/pages/HistoricoImportacoes";

function Router() {
  return (
    <DashboardLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/servicos" component={Servicos} />
        <Route path="/servicos/novo" component={ServicoForm} />
        <Route path="/servicos/:id" component={ServicoDetalhe} />
        <Route path="/servicos/:id/editar" component={ServicoForm} />
        <Route path="/gestores" component={Gestores} />
        <Route path="/alertas" component={Alertas} />
        <Route path="/importar" component={Importar} />
        <Route path="/obs-mes" component={ObsMes} />
        <Route path="/usuarios" component={Usuarios} />
        <Route path="/contratos" component={Contratos} />
        <Route path="/contratos/:id" component={ContratoDetalhe} />
        <Route path="/contratos-dashboard" component={ContratosDashboard} />
        <Route path="/importar-contratos" component={ImportarContratos} />
        <Route path="/comas" component={Comas} />
        <Route path="/comas/:id">{(params) => <ComasDetalhe id={Number(params.id)} />}</Route>
        <Route path="/comas-dashboard" component={ComasDashboard} />
        <Route path="/importar-comas" component={ImportarComas} />
        <Route path="/comas-manutencoes" component={ComasManutencoes} />
        <Route path="/historico-importacoes" component={HistoricoImportacoes} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </DashboardLayout>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster richColors position="top-right" />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
