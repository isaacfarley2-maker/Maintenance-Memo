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

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,         // data stays fresh for 30s — no refetch on every mount
      gcTime: 5 * 60_000,        // keep unused cache for 5 min
      retry: 1,                  // one retry on failure, then show error
      refetchOnWindowFocus: false, // don't refetch when user switches tabs
    },
  },
});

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
