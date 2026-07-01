import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import Layout from "@/components/Layout";
import HomePage from "@/pages/HomePage";
import CalculatorPage from "@/pages/CalculatorPage";
import AssistantPage from "@/pages/AssistantPage";
import NotebookPage from "@/pages/NotebookPage";
import ReagentPrepPage from "@/pages/ReagentPrepPage";
import ReportPage from "@/pages/ReportPage";
import LibraryPage from "@/pages/LibraryPage";
import NotFoundPage from "@/pages/NotFoundPage";

export default function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/calculator/:slug" element={<CalculatorPage />} />
            <Route path="/assistant" element={<AssistantPage />} />
            <Route path="/notebook" element={<NotebookPage />} />
            <Route path="/reagent-prep" element={<ReagentPrepPage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/report" element={<ReportPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" />
    </div>
  );
}
