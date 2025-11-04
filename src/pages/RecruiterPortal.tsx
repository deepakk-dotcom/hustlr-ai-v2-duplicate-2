import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import Layout from "@/components/Layout";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface RequirementStats {
  id: string;
  company_name: string;
  role: string;
  matches: number;
  shortlisted: number;
  rejected: number;
}

const RecruiterPortal = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [requirements, setRequirements] = useState<RequirementStats[]>([]);

  useEffect(() => {
    checkAuth();
    fetchRequirements();
  }, []);

  const checkAuth = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        navigate("/login");
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('user_id', session.user.id)
        .single();

      if (profile?.role !== 'recruiter') {
        toast.error("Access denied. Recruiter account required.");
        await supabase.auth.signOut();
        navigate("/login");
        return;
      }

      setIsLoading(false);
    } catch (error) {
      navigate("/login");
    }
  };

  const fetchRequirements = async () => {
    try {
      const { data: jobReqs, error: jobError } = await supabase
        .from('job_requirements')
        .select('id, company_name, role');

      if (jobError) throw jobError;

      const statsPromises = (jobReqs || []).map(async (job) => {
        const { data: matches, error: matchError } = await supabase
          .from('candidate_matches')
          .select('status')
          .eq('job_requirement_id', job.id);

        if (matchError) throw matchError;

        const totalMatches = matches?.length || 0;
        const shortlisted = matches?.filter(m => m.status === 'shortlisted').length || 0;
        const rejected = matches?.filter(m => m.status === 'rejected').length || 0;

        return {
          id: job.id,
          company_name: job.company_name,
          role: job.role,
          matches: totalMatches,
          shortlisted,
          rejected,
        };
      });

      const stats = await Promise.all(statsPromises);
      setRequirements(stats);
    } catch (error) {
      console.error('Error fetching requirements:', error);
      toast.error("Failed to load requirements");
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Logged out successfully");
    navigate("/login");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Layout>
      <div className="p-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">CR Portal</h1>
            <p className="text-muted-foreground mt-2">Welcome back! Manage your job postings and candidates.</p>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Requirements</CardTitle>
          </CardHeader>
          <CardContent>
            {requirements.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No requirements posted yet
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Company Name</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="text-right">Matches</TableHead>
                    <TableHead className="text-right">Shortlisted</TableHead>
                    <TableHead className="text-right">Rejected</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requirements.map((req) => (
                    <TableRow key={req.id}>
                      <TableCell className="font-medium">{req.company_name}</TableCell>
                      <TableCell>{req.role}</TableCell>
                      <TableCell className="text-right">{req.matches}</TableCell>
                      <TableCell className="text-right">{req.shortlisted}</TableCell>
                      <TableCell className="text-right">{req.rejected}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default RecruiterPortal;
