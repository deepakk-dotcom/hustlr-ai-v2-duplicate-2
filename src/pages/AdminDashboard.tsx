import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Shield, Building2, Users, UserCheck, LogOut, Search } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface CompanyOverview {
  company_name: string;
  matched: number;
  shortlisted: number;
  rejected: number;
}

interface CandidateData {
  id: string;
  name: string;
  email: string;
  resume_url: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  current_location: string | null;
  skills: string[];
  admin_action: string | null;
  open_to_work: boolean;
}

interface StudentOverview {
  id: string;
  name: string;
  email: string;
  matched: number;
  shortlisted: number;
  rejected: number;
  open_to_work: boolean;
}

const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [companies, setCompanies] = useState<CompanyOverview[]>([]);
  const [candidates, setCandidates] = useState<CandidateData[]>([]);
  const [students, setStudents] = useState<StudentOverview[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [workStatusFilter, setWorkStatusFilter] = useState<string>("all");
  const [actionDialog, setActionDialog] = useState<{ open: boolean; candidateId: string | null; action: string | null; currentAction: string | null }>({
    open: false,
    candidateId: null,
    action: null,
    currentAction: null,
  });
  const navigate = useNavigate();
  const { toast } = useToast();

  // Define load functions with useCallback to prevent unnecessary re-renders
  const loadCandidates = useCallback(async () => {
    console.log('Loading candidates...');
    const { data: candidatesData } = await supabase
      .from("candidates")
      .select(`
        id,
        name,
        email,
        resume_url,
        linkedin_url,
        portfolio_url,
        current_location,
        skills,
        open_to_work
      `);

    if (!candidatesData) return;

    const candidatesWithActions = await Promise.all(
      candidatesData.map(async (candidate) => {
        const { data: action } = await supabase
          .from("admin_candidate_actions")
          .select("action")
          .eq("candidate_id", candidate.id)
          .single();

        return {
          ...candidate,
          admin_action: action?.action || null,
        };
      })
    );

    setCandidates(candidatesWithActions);
    console.log('Candidates loaded:', candidatesWithActions.length);
  }, []);

  const loadStudents = useCallback(async () => {
    console.log('Loading students...');
    const { data: studentsData } = await supabase
      .from("candidates")
      .select("id, name, email, open_to_work");

    if (!studentsData) return;

    const studentStats = await Promise.all(
      studentsData.map(async (student) => {
        const { data: matches } = await supabase
          .from("candidate_matches")
          .select("status")
          .eq("candidate_id", student.id);

        const matched = matches?.length || 0;
        const shortlisted = matches?.filter((m) => m.status === "shortlisted").length || 0;
        const rejected = matches?.filter((m) => m.status === "rejected").length || 0;

        return {
          ...student,
          matched,
          shortlisted,
          rejected,
        };
      })
    );

    setStudents(studentStats);
    console.log('Students loaded:', studentStats.length);
  }, []);

  useEffect(() => {
    checkAdminAccess();
  }, []);

  // Set up real-time subscription after component mounts
  useEffect(() => {
    console.log('Setting up real-time subscription for candidates table...');
    
    const channel = supabase
      .channel('candidates-realtime-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'candidates'
        },
        (payload) => {
          console.log('✅ Real-time update received:', payload);
          console.log('Updated candidate:', payload.new);
          
          // Reload data when any candidate is updated
          loadCandidates();
          loadStudents();
        }
      )
      .subscribe((status) => {
        console.log('Subscription status:', status);
      });

    return () => {
      console.log('Cleaning up real-time subscription');
      supabase.removeChannel(channel);
    };
  }, [loadCandidates, loadStudents]);

  const checkAdminAccess = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      navigate("/auth/admin");
      return;
    }

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("user_id", session.user.id)
      .single();

    if (error || profile?.role !== "admin") {
      toast({
        title: "Access Denied",
        description: "Admin access required",
        variant: "destructive",
      });
      navigate("/login");
      return;
    }

    loadData();
  };

  const loadData = async () => {
    setLoading(true);
    await Promise.all([loadCompanies(), loadCandidates(), loadStudents()]);
    setLoading(false);
  };

  const loadCompanies = async () => {
    const { data: jobs } = await supabase
      .from("job_requirements")
      .select("id, company_name");

    if (!jobs) return;

    const companyStats = await Promise.all(
      jobs.map(async (job) => {
        const { data: matches } = await supabase
          .from("candidate_matches")
          .select("status")
          .eq("job_requirement_id", job.id);

        const matched = matches?.length || 0;
        const shortlisted = matches?.filter((m) => m.status === "shortlisted").length || 0;
        const rejected = matches?.filter((m) => m.status === "rejected").length || 0;

        return {
          company_name: job.company_name,
          matched,
          shortlisted,
          rejected,
        };
      })
    );

    setCompanies(companyStats);
  };

  const handleAdminAction = async () => {
    if (!actionDialog.candidateId) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      if (actionDialog.action === null) {
        // Delete the action to set back to "Open to Work"
        const { error } = await supabase
          .from("admin_candidate_actions")
          .delete()
          .eq("candidate_id", actionDialog.candidateId);

        if (error) throw error;

        toast({
          title: "Action recorded",
          description: "Candidate marked as Open to Work",
        });
      } else {
        const { error } = await supabase
          .from("admin_candidate_actions")
          .upsert({
            candidate_id: actionDialog.candidateId,
            admin_user_id: user.id,
            action: actionDialog.action,
          });

        if (error) throw error;

        toast({
          title: "Action recorded",
          description: `Candidate marked as ${actionDialog.action === "opted_out" ? "Opted Out" : 
                       actionDialog.action === "selected" ? "Selected" : 
                       actionDialog.action === "blacklisted" ? "Blacklisted" : actionDialog.action}`,
        });
      }

      setActionDialog({ open: false, candidateId: null, action: null, currentAction: null });
      loadCandidates();
    } catch (error: any) {
      toast({
        title: "Action failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login");
  };

  const filteredCandidates = candidates.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.current_location?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredStudents = students.filter(
    (s) =>
      (s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.email.toLowerCase().includes(searchTerm.toLowerCase())) &&
      (workStatusFilter === "all" || 
       (workStatusFilter === "open" && s.open_to_work) ||
       (workStatusFilter === "opted_out" && !s.open_to_work))
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="w-8 h-8 text-primary" />
            <div>
              <h1 className="text-2xl font-bold">Admin Dashboard</h1>
              <p className="text-sm text-muted-foreground">Hustlr Platform Management</p>
            </div>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="companies" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="companies">
              <Building2 className="w-4 h-4 mr-2" />
              Company Overview
            </TabsTrigger>
            <TabsTrigger value="candidates">
              <UserCheck className="w-4 h-4 mr-2" />
              Candidate Management
            </TabsTrigger>
            <TabsTrigger value="students">
              <Users className="w-4 h-4 mr-2" />
              Student Overview
            </TabsTrigger>
          </TabsList>

          <TabsContent value="companies">
            <Card>
              <CardHeader>
                <CardTitle>Company-wise Overview</CardTitle>
                <CardDescription>View all companies and their recruitment stats</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Company Name</TableHead>
                      <TableHead className="text-center">Matched</TableHead>
                      <TableHead className="text-center">Shortlisted</TableHead>
                      <TableHead className="text-center">Rejected</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {companies.map((company, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{company.company_name}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline">{company.matched}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge className="bg-green-500/10 text-green-500 hover:bg-green-500/20">
                            {company.shortlisted}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="destructive">{company.rejected}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="candidates">
            <Card>
              <CardHeader>
                <CardTitle>Candidate Management</CardTitle>
                <CardDescription>Mark candidates as Selected or Blacklisted</CardDescription>
                <div className="flex items-center gap-2 mt-4">
                  <Search className="w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, email, or location..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="max-w-sm"
                  />
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Overview</TableHead>
                      <TableHead>Skills</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCandidates.map((candidate) => (
                      <TableRow key={candidate.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{candidate.name}</p>
                            <p className="text-sm text-muted-foreground">{candidate.email}</p>
                          </div>
                        </TableCell>
                        <TableCell>{candidate.current_location || "N/A"}</TableCell>
                        <TableCell>{candidate.skills.length > 0 ? `${candidate.skills.length} skills` : "N/A"}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {candidate.skills.slice(0, 2).map((skill, idx) => (
                              <Badge key={idx} variant="secondary" className="text-xs">
                                {skill}
                              </Badge>
                            ))}
                            {candidate.skills.length > 2 && (
                              <Badge variant="secondary" className="text-xs">
                                +{candidate.skills.length - 2}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {candidate.admin_action === "selected" && (
                            <Badge className="bg-green-500 hover:bg-green-600">Selected</Badge>
                          )}
                          {candidate.admin_action === "blacklisted" && (
                            <Badge variant="destructive">Blacklisted</Badge>
                          )}
                          {candidate.admin_action === "opted_out" && (
                            <Badge variant="secondary">Opted Out</Badge>
                          )}
                          {!candidate.admin_action && candidate.open_to_work && (
                            <Badge className="bg-green-500/10 text-green-500 hover:bg-green-500/20 border-green-500/20">Open to Work</Badge>
                          )}
                          {!candidate.admin_action && !candidate.open_to_work && (
                            <Badge variant="destructive" className="bg-destructive/10 text-destructive hover:bg-destructive/20">Opted Out</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Select
                            value={candidate.admin_action || "open_to_work"}
                            onValueChange={(value) => {
                              if (value === "open_to_work") {
                                // Clear the action by deleting the record
                                setActionDialog({ 
                                  open: true, 
                                  candidateId: candidate.id, 
                                  action: null,
                                  currentAction: candidate.admin_action 
                                });
                              } else {
                                setActionDialog({ 
                                  open: true, 
                                  candidateId: candidate.id, 
                                  action: value,
                                  currentAction: candidate.admin_action 
                                });
                              }
                            }}
                          >
                            <SelectTrigger className="w-[160px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-background z-50">
                              <SelectItem value="open_to_work">Open to Work</SelectItem>
                              <SelectItem value="selected">Selected</SelectItem>
                              <SelectItem value="blacklisted">Blacklisted</SelectItem>
                              <SelectItem value="opted_out">Opted Out</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="students">
            <Card>
              <CardHeader>
                <CardTitle>Student-wise Overview</CardTitle>
                <CardDescription>View all students and their application stats</CardDescription>
                <div className="flex items-center gap-2 mt-4">
                  <Search className="w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name or email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="max-w-sm"
                  />
                  <Select value={workStatusFilter} onValueChange={setWorkStatusFilter}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Students</SelectItem>
                      <SelectItem value="open">Open to Work</SelectItem>
                      <SelectItem value="opted_out">Opted Out</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-center">Matched</TableHead>
                      <TableHead className="text-center">Shortlisted</TableHead>
                      <TableHead className="text-center">Rejected</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredStudents.map((student) => (
                      <TableRow key={student.id}>
                        <TableCell className="font-medium">{student.name}</TableCell>
                        <TableCell className="text-muted-foreground">{student.email}</TableCell>
                        <TableCell>
                          {student.open_to_work ? (
                            <Badge className="bg-green-500/10 text-green-500 hover:bg-green-500/20 border-green-500/20">
                              Open to Work
                            </Badge>
                          ) : (
                            <Badge variant="destructive" className="bg-destructive/10 text-destructive hover:bg-destructive/20">
                              Opted Out
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline">{student.matched}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge className="bg-green-500/10 text-green-500 hover:bg-green-500/20">
                            {student.shortlisted}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="destructive">{student.rejected}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      <AlertDialog open={actionDialog.open} onOpenChange={(open) => setActionDialog({ ...actionDialog, open })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Action</AlertDialogTitle>
            <AlertDialogDescription>
              {actionDialog.action ? (
                <>
                  Are you sure you want to mark this candidate as{" "}
                  <span className="font-semibold text-foreground">
                    {actionDialog.action === "opted_out" ? "Opted Out" : 
                     actionDialog.action === "selected" ? "Selected" : 
                     actionDialog.action === "blacklisted" ? "Blacklisted" : actionDialog.action}
                  </span>? This action will update their status in the system.
                </>
              ) : (
                <>
                  Are you sure you want to mark this candidate as{" "}
                  <span className="font-semibold text-foreground">Open to Work</span>? This will clear their current status.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleAdminAction}
              className={actionDialog.action === "blacklisted" ? "bg-destructive hover:bg-destructive/90" : ""}
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminDashboard;
