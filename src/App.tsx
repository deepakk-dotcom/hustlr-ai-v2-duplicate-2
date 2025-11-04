import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import JobForm from "./pages/JobForm";
import Matches from "./pages/Matches";
import Shortlisted from "./pages/Shortlisted";
import Rejected from "./pages/Rejected";
import StudentProfile from "./pages/StudentProfile";
import Login from "./pages/Login";
import StudentAuth from "./pages/auth/StudentAuth";
import RecruiterAuth from "./pages/auth/RecruiterAuth";
import AdminAuth from "./pages/auth/AdminAuth";
import RecruiterPortal from "./pages/RecruiterPortal";
import AdminDashboard from "./pages/AdminDashboard";
import NotFound from "./pages/NotFound";
import ImportCandidates from "./pages/ImportCandidates";
import RecruiterView from "./pages/RecruiterView";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/auth/student" element={<StudentAuth />} />
          <Route path="/auth/recruiter" element={<RecruiterAuth />} />
          <Route path="/auth/admin" element={<AdminAuth />} />
          <Route path="/recruiter-view/:token" element={<RecruiterView />} />
          
          {/* Student routes */}
          <Route path="/student-profile" element={<StudentProfile />} />
          
          {/* Recruiter routes */}
          <Route path="/recruiter-portal" element={<RecruiterPortal />} />
          
          {/* Admin routes */}
          <Route path="/admin-dashboard" element={<AdminDashboard />} />
          <Route path="/import-candidates" element={<ImportCandidates />} />
          
          {/* Recruiter portal with layout */}
          <Route path="*" element={
            <Layout>
              <Routes>
                <Route path="/" element={<RecruiterPortal />} />
                <Route path="/job-form" element={<JobForm />} />
                <Route path="/matches" element={<Matches />} />
                <Route path="/shortlisted" element={<Shortlisted />} />
                <Route path="/rejected" element={<Rejected />} />
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Layout>
          } />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
