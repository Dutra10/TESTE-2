import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import AuthPage from "@/pages/auth";
import BarberDashboard from "@/pages/barber/dashboard";
import BarberAgenda from "@/pages/barber/agenda";
import BarberServices from "@/pages/barber/services";
import BarberCollaborators from "@/pages/barber/collaborators";
import BarberExpenses from "@/pages/barber/expenses";
import BarberSettings from "@/pages/barber/settings";
import BookingPage from "@/pages/client/booking";
import ClientAppointments from "@/pages/client/appointments";

function Router() {
  return (
    <Switch>
      <Route path="/" component={() => <Redirect to="/auth" />} />
      <Route path="/auth" component={AuthPage} />
      
      {/* Barber Routes */}
      <Route path="/barber/dashboard" component={BarberDashboard} />
      <Route path="/barber/agenda" component={BarberAgenda} />
      <Route path="/barber/services" component={BarberServices} />
      <Route path="/barber/collaborators" component={BarberCollaborators} />
      <Route path="/barber/expenses" component={BarberExpenses} />
      <Route path="/barber/settings" component={BarberSettings} />
      
      {/* Client Routes */}
      <Route path="/barbearia/:slug/agendar" component={BookingPage} />
      <Route path="/barbearia/:slug/colaborador/:collaboratorSlug/agendar" component={BookingPage} />
      <Route path="/client/appointments" component={ClientAppointments} />
      <Route path="/client/dashboard" component={() => <Redirect to="/client/appointments" />} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
