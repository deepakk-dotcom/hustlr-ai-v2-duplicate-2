import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import CandidateCard from "@/components/CandidateCard";
import { GenerateRecruiterLinkModal } from "@/components/GenerateRecruiterLinkModal";
import { Loader2, ArrowLeft, Share2 } from "lucide-react";
import { toast } from "sonner";

const Matches = () => {
  const navigate = useNavigate();
  const [companies, setCompanies] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<string>("all");
  const [selectedRole, setSelectedRole] = useState<string>("all");
  const [matches, setMatches] = useState<any[]>([]);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [displayCount, setDisplayCount] = useState(5);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [selectedJobReqId, setSelectedJobReqId] = useState<string>("");

  useEffect(() => {
    fetchFilters();
  }, []);

  useEffect(() => {
    fetchMatches();
  }, [selectedCompany, selectedRole]);

  const fetchFilters = async () => {
    try {
      const { data, error } = await supabase
        .from("job_requirements")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Extract unique companies and roles
      const uniqueCompanies = [...new Set(data?.map(j => j.company_name) || [])];
      const uniqueRoles = [...new Set(data?.map(j => j.role) || [])];

      setCompanies(uniqueCompanies.map(c => ({ name: c })));
      setRoles(uniqueRoles.map(r => ({ name: r })));
    } catch (error: any) {
      toast.error("Failed to load filters");
      console.error(error);
    }
  };

  const fetchMatches = async () => {
    setIsLoading(true);
    try {
      let query = supabase
        .from("candidate_matches")
        .select(`
          *,
          job_requirements (*)
        `)
        .neq("status", "rejected")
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
      toast.error("Failed to load matches");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const getCandidateForMatch = (match: any) => {
    return candidates.find(c => c.id === match.candidate_id);
  };

  const displayedMatches = matches.slice(0, displayCount);

  return (
    <div className="container max-w-7xl py-8 px-4">
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => navigate("/")}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Job Form
        </Button>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Candidate Matches</h1>
            <p className="text-muted-foreground mt-1">
              AI-powered candidate recommendations
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-4">
            {matches.length > 0 && (
              <Button
                variant="default"
                onClick={() => {
                  // Get job requirement ID from the first match
                  if (matches[0]) {
                    setSelectedJobReqId(matches[0].job_requirement_id);
                    setShowLinkModal(true);
                  }
                }}
                className="gap-2"
              >
                <Share2 className="w-4 h-4" />
                Generate Recruiter Link
              </Button>
            )}
            {/* Company Filter */}
            <Select value={selectedCompany} onValueChange={setSelectedCompany}>
              <SelectTrigger className="w-full md:w-[200px]">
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
              <SelectTrigger className="w-full md:w-[200px]">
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
            No matches found{selectedCompany !== "all" || selectedRole !== "all" ? " with the selected filters" : " yet. Post a job requirement to get started"}!
          </p>
          <Button onClick={() => navigate("/")} className="mt-4">
            Post Job Requirement
          </Button>
        </div>
      ) : (
        <>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedMatches.map((match) => {
              const candidate = getCandidateForMatch(match);
              if (!candidate) return null;
              return (
                <CandidateCard
                  key={match.id}
                  candidate={candidate}
                  match={match}
                  onUpdate={fetchMatches}
                />
              );
            })}
          </div>

          {matches.length > displayCount && (
            <div className="mt-8 text-center">
              <Button
                variant="outline"
                onClick={() => setDisplayCount(prev => prev + 5)}
              >
                Load More ({matches.length - displayCount} remaining)
              </Button>
            </div>
          )}

          {displayCount < matches.length && displayCount >= matches.length && (
            <div className="mt-8 text-center">
              <Button
                variant="outline"
                onClick={() => setDisplayCount(matches.length)}
              >
                View All ({matches.length} candidates)
              </Button>
            </div>
          )}
        </>
      )}

      <GenerateRecruiterLinkModal
        open={showLinkModal}
        onOpenChange={setShowLinkModal}
        jobRequirementId={selectedJobReqId}
        initialCompanyName={selectedCompany !== "all" ? selectedCompany : ""}
        initialRoleTitle={selectedRole !== "all" ? selectedRole : ""}
        initialNumProfiles={matches.length}
      />
    </div>
  );
};

export default Matches;