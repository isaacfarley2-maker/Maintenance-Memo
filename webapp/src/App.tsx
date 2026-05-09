import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Index from "./pages/Index";
import NewMemo from "./pages/NewMemo";
import ViewMemo from "./pages/ViewMemo";
import Inbox from "./pages/Inbox";
import CommentPage from "./pages/CommentPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          {/* Layout wraps Memos + Inbox tabs (shared header + bottom nav) */}
          <Route element={<Layout />}>
            <Route path="/" element={<Index />} />
            <Route path="/inbox" element={<Inbox />} />
          </Route>
          {/* Full-screen pages without tab bar */}
          <Route path="/new" element={<NewMemo />} />
          <Route path="/memo/:id" element={<ViewMemo />} />
          {/* Public page — no login */}
          <Route path="/comment/:memoId" element={<CommentPage />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
