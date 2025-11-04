import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Copy, Check } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface GenerateRecruiterLinkModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobRequirementId: string;
  initialCompanyName?: string;
  initialRoleTitle?: string;
  initialNumProfiles?: number;
}

export function GenerateRecruiterLinkModal({ 
  open, 
  onOpenChange,
  jobRequirementId,
  initialCompanyName = "",
  initialRoleTitle = "",
  initialNumProfiles = 1
}: GenerateRecruiterLinkModalProps) {
  const [recruiterEmail, setRecruiterEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [expiryDate, setExpiryDate] = useState<Date>(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
  );
  const [numProfiles, setNumProfiles] = useState<number>(1);
  const [maxCandidates, setMaxCandidates] = useState<number>(0);
  const [generatedLink, setGeneratedLink] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open && jobRequirementId) {
      fetchMatchCount();
      // Auto-fill fields from props
      setCompanyName(initialCompanyName);
      setRoleTitle(initialRoleTitle);
      setNumProfiles(initialNumProfiles);
    }
  }, [open, jobRequirementId, initialCompanyName, initialRoleTitle, initialNumProfiles]);

  const fetchMatchCount = async () => {
    try {
      const { count, error } = await supabase
        .from('candidate_matches')
        .select('*', { count: 'exact', head: true })
        .eq('job_requirement_id', jobRequirementId)
        .eq('status', 'pending');

      if (error) throw error;
      setMaxCandidates(count || 0);
      setNumProfiles(Math.min(1, count || 0));
    } catch (error) {
      console.error("Error fetching match count:", error);
    }
  };

  const generateLink = async () => {
    setIsGenerating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      console.log("User authenticated:", user.id);
      console.log("Insert data:", {
        generated_by: user.id,
        recruiter_email: recruiterEmail,
        company_name: companyName,
        role_title: roleTitle,
        job_requirement_id: jobRequirementId,
        expiry_date: expiryDate.toISOString(),
        num_profiles_shared: numProfiles,
      });

      // Generate a unique token
      const token = crypto.randomUUID();
      
      // Insert into temporary_links table
      const { data, error } = await supabase
        .from('temporary_links')
        .insert({
          generated_by: user.id,
          recruiter_email: recruiterEmail,
          company_name: companyName,
          role_title: roleTitle,
          link_token: token,
          job_requirement_id: jobRequirementId,
          expiry_date: expiryDate.toISOString(),
          num_profiles_shared: numProfiles,
        })
        .select();

      if (error) {
        console.error("Supabase error:", error);
        throw error;
      }

      console.log("Insert successful:", data);

      // Generate the full URL
      const link = `${window.location.origin}/recruiter-view/${token}`;
      setGeneratedLink(link);
      toast.success("Recruiter link generated successfully!");
    } catch (error) {
      console.error("Error generating link:", error);
      toast.error(`Failed to generate recruiter link: ${error.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedLink);
    setCopied(true);
    toast.success("Link copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClose = () => {
    setRecruiterEmail("");
    setCompanyName("");
    setRoleTitle("");
    setExpiryDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
    setNumProfiles(1);
    setGeneratedLink("");
    setCopied(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Generate Recruiter Link</DialogTitle>
        </DialogHeader>

        {!generatedLink ? (
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="companyName">Company Name</Label>
              <Input
                id="companyName"
                type="text"
                placeholder="e.g., Google"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required
              />
              <p className="text-xs text-muted-foreground">
                Autofilled based on current filters — editable
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="roleTitle">Role Title</Label>
              <Input
                id="roleTitle"
                type="text"
                placeholder="e.g., UI/UX Design Intern"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                required
              />
              <p className="text-xs text-muted-foreground">
                Autofilled based on current filters — editable
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Recruiter's Email ID (required)</Label>
              <Input
                id="email"
                type="email"
                placeholder="recruiter@company.com"
                value={recruiterEmail}
                onChange={(e) => setRecruiterEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="numProfiles">Number of Profiles to Share</Label>
              <Input
                id="numProfiles"
                type="number"
                min="1"
                max={maxCandidates}
                value={numProfiles}
                onChange={(e) => setNumProfiles(Math.min(maxCandidates, Math.max(1, parseInt(e.target.value) || 1)))}
                required
              />
              <p className="text-xs text-muted-foreground">
                Autofilled based on current filters — editable
              </p>
              <p className="text-sm text-muted-foreground">
                Maximum available candidates: {maxCandidates}. Only the top matches will be shared.
              </p>
            </div>

            <div className="space-y-2">
              <Label>Expiry Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !expiryDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {expiryDate ? format(expiryDate, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={expiryDate}
                    onSelect={(date) => date && setExpiryDate(date)}
                    disabled={(date) => date < new Date()}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        ) : (
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Generated Link</Label>
              <div className="flex gap-2">
                <Input
                  value={generatedLink}
                  readOnly
                  className="font-mono text-sm"
                />
                <Button
                  size="icon"
                  variant="outline"
                  onClick={copyToClipboard}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              This link expires on {format(expiryDate, "PPP")}
            </p>
          </div>
        )}

        <DialogFooter>
          {!generatedLink ? (
            <>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button 
                onClick={generateLink} 
                disabled={isGenerating || !companyName.trim() || !roleTitle.trim() || !recruiterEmail.trim()}
              >
                {isGenerating ? "Generating..." : "Generate Link"}
              </Button>
            </>
          ) : (
            <Button onClick={handleClose} className="w-full">
              Done
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
