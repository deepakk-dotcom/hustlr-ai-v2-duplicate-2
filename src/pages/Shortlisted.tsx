import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import CandidateCard from "@/components/CandidateCard";
import { Loader2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

const Shortlisted = () => {
  const navigate = useNavigate();
  const [companies, setCompanies] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<string>("all");
  const [selectedRole, setSelectedRole] = useState<string>("all");
  const [matches, setMatches] = useState<any[]>([]);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchFilters();
  }, []);

  useEffect(() => {
    fetchShortlisted();
  }, [selectedCompany, selectedRole]);

  const fetchFilters = async () => {
    try {
      // Get all shortlisted matches first
      const { data: matchData, error: matchError } = await supabase
        .from("candidate_matches")
        .select("job_requirement_id")
        .eq("status", "shortlisted");

      if (matchError) throw matchError;

      const jobIds = [...new Set(matchData?.map(m => m.job_requirement_id) || [])];
      
      if (jobIds.length > 0) {
        const { data: jobData, error: jobError } = await supabase
          .from("job_requirements")
          .select("*")
          .in("id", jobIds)
          .order("created_at", { ascending: false });

        if (jobError) throw jobError;

        // Extract unique companies and roles
        const uniqueCompanies = [...new Set(jobData?.map(j => j.company_name) || [])];
        const uniqueRoles = [...new Set(jobData?.map(j => j.role) || [])];

        setCompanies(uniqueCompanies.map(c => ({ name: c })));
        setRoles(uniqueRoles.map(r => ({ name: r })));
      }
    } catch (error: any) {
      toast.error("Failed to load filters");
      console.error(error);
    }
  };

  const fetchShortlisted = async () => {
    setIsLoading(true);
    try {
      let query = supabase
        .from("candidate_matches")
        .select(`
          *,
          job_requirements (*)
        `)
        .eq("status", "shortlisted")
        .order("match_score", { ascending: false });

      const { data: matchData, error: matchError } = await query;

      if (matchError) throw matchError;

      // Filter by company and role on client side
      let filteredMatches = matchData || [];
      
      if (selectedCompany !== "all") {
        filteredMatches = filteredMatches.filter(m => 
          m.job_requirements?.company_name === selectedCompany
        );
      }

      if (selectedRole !== "all") {
        filteredMatches = filteredMatches.filter(m => 
          m.job_requirements?.role === selectedRole
        );
      }

      const candidateIds = filteredMatches.map(m => m.candidate_id) || [];
      
      if (candidateIds.length > 0) {
        const { data: candidateData, error: candidateError } = await supabase
          .from("candidates")
          .select("*")
          .in("id", candidateIds);

        if (candidateError) throw candidateError;

        setMatches(filteredMatches);
        setCandidates(candidateData || []);
      } else {
        setMatches([]);
        setCandidates([]);
      }
    } catch (error: any) {
      toast.error("Failed to load shortlisted candidates");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const getCandidateForMatch = (match: any) => {
    return candidates.find(c => c.id === match.candidate_id);
  };

  return (
    <div className="container max-w-7xl py-8 px-4">
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => navigate("/matches")}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Matches
        </Button>

        <div className="flex flex-col gap-4">
          <div>
            <h1 className="text-3xl font-bold">Shortlisted Candidates</h1>
            <p className="text-muted-foreground mt-1">
              Your top candidate selections
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-4">
            {/* Company Filter */}
            <Select value={selectedCompany} onValueChange={setSelectedCompany}>
              <SelectTrigger className="w-full md:w-[250px]">
                <SelectValue placeholder="All Companies" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Companies</SelectItem>
                {companies.map((company) => (
                  <SelectItem key={company.name} value={company.name}>
                    {company.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Role Filter */}
            <Select value={selectedRole} onValueChange={setSelectedRole}>
              <SelectTrigger className="w-full md:w-[250px]">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {roles.map((role) => (
                  <SelectItem key={role.name} value={role.name}>
                    {role.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {(selectedCompany !== "all" || selectedRole !== "all") && (
              <Button
                variant="outline"
                onClick={() => {
                  setSelectedCompany("all");
                  setSelectedRole("all");
                }}
              >
                Clear Filters
              </Button>
            )}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : matches.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-muted-foreground">
            No shortlisted candidates{selectedCompany !== "all" || selectedRole !== "all" ? " with the selected filters" : " yet. Start by reviewing your matches"}!
          </p>
          <Button onClick={() => navigate("/matches")} className="mt-4">
            View Matches
          </Button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {matches.map((match) => {
            const candidate = getCandidateForMatch(match);
            if (!candidate) return null;
            return (
              <CandidateCard
                key={match.id}
                candidate={candidate}
                match={match}
                onUpdate={fetchShortlisted}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Shortlisted;
