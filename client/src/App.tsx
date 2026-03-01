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
import Usuarios from "./pages/Usuarios";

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
