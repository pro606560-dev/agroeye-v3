import { HashRouter, Navigate, Route, Routes } from "react-router";
import { CalendarPage } from "./features/calendar/CalendarPage.tsx";
import { Home } from "./features/home/Home.tsx";
import { PlanPage } from "./features/plan/PlanPage.tsx";
import { PlotForm } from "./features/plot/PlotForm.tsx";
import { PlotPage } from "./features/plots/PlotPage.tsx";
import { PlotsPage } from "./features/plots/PlotsPage.tsx";
import { RecommendPage } from "./features/recommend/RecommendPage.tsx";
import { SettingsPage } from "./features/settings/SettingsPage.tsx";
import { UpdateBar } from "./ui/UpdateBar.tsx";

export function App() {
  return (
    <HashRouter>
      <UpdateBar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/plot/:plotId" element={<PlotForm />} />
        <Route path="/plan/:cropId" element={<PlanPage />} />
        <Route path="/recommend" element={<RecommendPage />} />
        <Route path="/plots" element={<PlotsPage />} />
        <Route path="/plots/:plotId" element={<PlotPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
