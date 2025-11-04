import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import CandidateCard from "@/components/CandidateCard";
import { toast } from "sonner";

interface TemporaryLink {
  id: string;
  job_requirement_id: string;
  expiry_date: string;
  recruiter_email: string | null;
  company_name: string | null;
  role_title: string | null;
  num_profiles_shared: number | null;
}

interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string;
  current_role_title: string;
  current_experience: string;
  skills: string[];
  linkedin_url: string;
  portfolio_url: string;
  resume_url: string;
}

interface Match {
  id: string;
  candidate_id: string;
  status: string;
  match_score: number;
  ai_match_summary: string;
  feedback: string;
}

const RecruiterView = () => {
  const { token } = useParams();
  const [isValid, setIsValid] = useState<boolean | null>(null);
  const [linkData, setLinkData] = useState<TemporaryLink | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    validateToken();
  }, [token]);

  const validateToken = async () => {
    try {
      const { data, error } = await supabase
        .from('temporary_links')
        .select('*')
        .eq('link_token', token)
        .single();

      if (error || !data) {
        setIsValid(false);
        setIsLoading(false);
        return;
      }

      // Check if link is expired
      const expiryDate = new Date(data.expiry_date);
      if (expiryDate < new Date()) {
        setIsValid(false);
        setIsLoading(false);
        toast.error("This recruiter link has expired");
        return;
      }

      setIsValid(true);
      setLinkData(data);
      await fetchMatches(data.job_requirement_id);
    } catch (error) {
      console.error('Error validating token:', error);
      setIsValid(false);
      setIsLoading(false);
    }
  };

  const fetchMatches = async (jobReqId: string) => {
    try {
      const { data: matchesData, error: matchError } = await supabase
        .from('candidate_matches')
        .select('*')
        .eq('job_requirement_id', jobReqId);

      if (matchError) throw matchError;

      setMatches(matchesData || []);

      // Fetch all candidates
      const candidateIds = matchesData?.map(m => m.candidate_id) || [];
      if (candidateIds.length > 0) {
        const { data: candidatesData, error: candError } = await supabase
          .from('candidates')
          .select('*')
          .in('id', candidateIds);

        if (candError) throw candError;
        setCandidates(candidatesData || []);
      }
    } catch (error) {
      console.error('Error fetching matches:', error);
      toast.error("Failed to load candidates");
    } finally {
      setIsLoading(false);
    }
  };

  const getCandidateForMatch = (match: Match) => {
    return candidates.find(c => c.id === match.candidate_id);
  };

  const handleUpdate = () => {
    if (linkData) {
      fetchMatches(linkData.job_requirement_id);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (isValid === false) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="text-destructive">Link Expired</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              This recruiter link has expired. Please contact your CR representative for a new link.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Sort by match score and limit to num_profiles_shared
  const sortedMatches = [...matches].sort((a, b) => (b.match_score || 0) - (a.match_score || 0));
  const limitedMatches = linkData?.num_profiles_shared 
    ? sortedMatches.slice(0, linkData.num_profiles_shared)
    : sortedMatches;

  const matchedCandidates = limitedMatches.filter(m => m.status === 'pending');
  const shortlistedCandidates = limitedMatches.filter(m => m.status === 'shortlisted');
  const rejectedCandidates = limitedMatches.filter(m => m.status === 'rejected');

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold">
            <span className="text-primary">H</span>ustlr - Recruiter View
          </h1>
          {linkData?.company_name && linkData?.role_title && (
            <div className="mt-4">
              <h2 className="text-2xl font-bold text-foreground">{linkData.company_name}</h2>
              <p className="text-muted-foreground">Role: {linkData.role_title}</p>
            </div>
          )}
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <Tabs defaultValue="matched" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="matched">
              Matched ({matchedCandidates.length})
            </TabsTrigger>
            <TabsTrigger value="shortlisted">
              Shortlisted ({shortlistedCandidates.length})
            </TabsTrigger>
            <TabsTrigger value="rejected">
              Rejected ({rejectedCandidates.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="matched" className="mt-6">
            {matchedCandidates.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  No matched candidates found
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {matchedCandidates.map((match) => {
                  const candidate = getCandidateForMatch(match);
                  if (!candidate) return null;
                  return (
                    <CandidateCard
                      key={match.id}
                      candidate={candidate}
                      match={match}
                      onUpdate={handleUpdate}
                    />
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="shortlisted" className="mt-6">
            {shortlistedCandidates.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  No shortlisted candidates yet
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {shortlistedCandidates.map((match) => {
                  const candidate = getCandidateForMatch(match);
                  if (!candidate) return null;
                  return (
                    <CandidateCard
                      key={match.id}
                      candidate={candidate}
                      match={match}
                      onUpdate={handleUpdate}
                    />
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="rejected" className="mt-6">
            {rejectedCandidates.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  No rejected candidates
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {rejectedCandidates.map((match) => {
                  const candidate = getCandidateForMatch(match);
                  if (!candidate) return null;
                  return (
                    <CandidateCard
                      key={match.id}
                      candidate={candidate}
                      match={match}
                      onUpdate={handleUpdate}
                    />
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>

        <div className="mt-8 text-center">
          <Card>
            <CardContent className="py-6">
              <p className="text-muted-foreground">
                ❓ Not satisfied?{" "}
                <a 
                  href={`mailto:${linkData?.recruiter_email || 'cr@hustlr.ai'}?subject=Request for More Candidates - ${linkData?.company_name || ''}&body=Hello,%0D%0A%0D%0AI would like to request more candidate profiles for the role: ${linkData?.role_title || ''} at ${linkData?.company_name || ''}.%0D%0A%0D%0AThank you!`}
                  className="text-primary hover:underline font-medium"
                >
                  Request your CR representative for more candidates
                </a>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default RecruiterView;
