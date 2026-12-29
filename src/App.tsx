import { HashRouter, Navigate, Route, Routes } from "react-router";
import { Home } from "./features/home/Home.tsx";
import { PlanPage } from "./features/plan/PlanPage.tsx";
import { PlotForm } from "./features/plot/PlotForm.tsx";

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/plot/:plotId" element={<PlotForm />} />
        <Route path="/plan/:cropId" element={<PlanPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
