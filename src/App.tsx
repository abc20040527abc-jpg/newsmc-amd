import { Navbar } from "./components/Navbar";
import { AboutPage } from "./pages/AboutPage";
import { ComplexityPage } from "./pages/ComplexityPage";
import { DashboardPage } from "./pages/DashboardPage";
import { Hero } from "./pages/Hero";
import { RiskPage } from "./pages/RiskPage";
import { ScorePage } from "./pages/ScorePage";
import { StrategyPage } from "./pages/StrategyPage";

export default function App() {
  return (
    <div className="min-h-screen bg-terminal-bg text-slate-100">
      <Navbar />
      <main>
        <Hero />
        <StrategyPage />
        <ScorePage />
        <DashboardPage />
        <RiskPage />
        <ComplexityPage />
        <AboutPage />
      </main>
      <footer className="border-t border-white/10 px-4 py-8 text-center text-xs text-slate-500">
        Crypto SMC Signal System - BingX primary source - Analysis display only - No automated trading
      </footer>
    </div>
  );
}
