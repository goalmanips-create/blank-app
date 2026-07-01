import { Outlet } from "react-router-dom";
import Header from "@/components/Header";
import FloatingAIChat from "@/components/FloatingAIChat";

export default function Layout() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />
      <main className="flex-1" data-testid="app-main">
        <Outlet />
      </main>
      <footer className="border-t border-slate-100 mt-24">
        <div className="mv-container py-10 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-slate-900 grid place-items-center text-white font-bold text-[10px]">M</div>
            <span className="font-medium text-slate-700">Molvix AI™</span>
            <span className="hidden md:inline">·</span>
            <span className="hidden md:inline">Smarter Science. Simpler Labs.</span>
          </div>
          <div>© {new Date().getFullYear()} Molvix AI. Built for scientists.</div>
        </div>
      </footer>
      <FloatingAIChat />
    </div>
  );
}
