import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const JobForm = () => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [formData, setFormData] = useState({
    companyName: "",
    role: "",
    jobType: "Fulltime",
    minCtc: "",
    maxCtc: "",
    minStipend: "",
    maxStipend: "",
    experienceLevel: "Fresher",
    experienceRange: "",
    officeLocation: "",
    mode: "Hybrid",
    skillsRequired: "",
    pocName: "",
    pocEmail: "",
    pocMobile: "",
    jd: "",
  });

  useEffect(() => {
    checkAuth();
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

      setIsAuthChecking(false);
    } catch (error) {
      navigate("/login");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Get current user
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Authentication required");
        navigate("/login");
        return;
      }

      // Insert job requirement
      const { data: jobReq, error: insertError } = await supabase
        .from("job_requirements")
        .insert({
          user_id: session.user.id,
          company_name: formData.companyName,
          role: formData.role,
          job_type: formData.jobType,
          min_ctc: formData.minCtc || null,
          max_ctc: formData.maxCtc || null,
          min_stipend: formData.minStipend || null,
          max_stipend: formData.maxStipend || null,
          experience_level: formData.experienceLevel,
          experience_range: formData.experienceRange || null,
          office_location: formData.officeLocation,
          mode: formData.mode,
          skills_required: formData.skillsRequired.split(",").map(s => s.trim()),
          poc_name: formData.pocName,
          poc_email: formData.pocEmail,
          poc_mobile: formData.pocMobile,
          jd: formData.jd,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      toast.success("Job requirement posted successfully!");

      // Call AI matching edge function
      const { error: matchError } = await supabase.functions.invoke("match-candidates", {
        body: { jobRequirementId: jobReq.id },
      });

      if (matchError) {
        console.error("Matching error:", matchError);
        toast.warning("Job posted but AI matching encountered an issue. You can retry from the matches page.");
      } else {
        toast.success("AI is matching candidates...");
      }

      navigate("/matches");
    } catch (error: any) {
      console.error("Error:", error);
      toast.error(error.message || "Failed to post job requirement");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isAuthChecking) {
    return (
      <div className="container max-w-4xl py-8 px-4 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto" />
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container max-w-4xl py-8 px-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-3xl">Post Job Requirement</CardTitle>
          <CardDescription>
            Fill out the details below and our AI will instantly match you with relevant candidates
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="companyName">Company Name</Label>
                <Input
                  id="companyName"
                  required
                  value={formData.companyName}
                  onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Input
                  id="role"
                  required
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="jobType">Job Type</Label>
                <Select
                  value={formData.jobType}
                  onValueChange={(value) => setFormData({ ...formData, jobType: value })}
                >
                  <SelectTrigger id="jobType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Fulltime">Fulltime</SelectItem>
                    <SelectItem value="Internship">Internship</SelectItem>
                    <SelectItem value="Traineeship + PPO">Traineeship + PPO</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Conditional fields based on Job Type */}
              {formData.jobType === "Fulltime" && (
                <>
                  <div className="space-y-2 animate-fade-in">
                    <Label htmlFor="minCtc">Min CTC (LPA)</Label>
                    <Input
                      id="minCtc"
                      type="number"
                      required
                      value={formData.minCtc}
                      onChange={(e) => setFormData({ ...formData, minCtc: e.target.value })}
                      placeholder="e.g., 12"
                    />
                  </div>
                  <div className="space-y-2 animate-fade-in">
                    <Label htmlFor="maxCtc">Max CTC (LPA)</Label>
                    <Input
                      id="maxCtc"
                      type="number"
                      required
                      value={formData.maxCtc}
                      onChange={(e) => setFormData({ ...formData, maxCtc: e.target.value })}
                      placeholder="e.g., 15"
                    />
                  </div>
                </>
              )}

              {formData.jobType === "Internship" && (
                <>
                  <div className="space-y-2 animate-fade-in">
                    <Label htmlFor="minStipend">Min Stipend (per month)</Label>
                    <Input
                      id="minStipend"
                      type="number"
                      required
                      value={formData.minStipend}
                      onChange={(e) => setFormData({ ...formData, minStipend: e.target.value })}
                      placeholder="e.g., 15000"
                    />
                  </div>
                  <div className="space-y-2 animate-fade-in">
                    <Label htmlFor="maxStipend">Max Stipend (per month)</Label>
                    <Input
                      id="maxStipend"
                      type="number"
                      required
                      value={formData.maxStipend}
                      onChange={(e) => setFormData({ ...formData, maxStipend: e.target.value })}
                      placeholder="e.g., 25000"
                    />
                  </div>
                </>
              )}

              {formData.jobType === "Traineeship + PPO" && (
                <>
                  <div className="space-y-2 animate-fade-in">
                    <Label htmlFor="minStipend">Min Stipend (per month)</Label>
                    <Input
                      id="minStipend"
                      type="number"
                      required
                      value={formData.minStipend}
                      onChange={(e) => setFormData({ ...formData, minStipend: e.target.value })}
                      placeholder="e.g., 15000"
                    />
                  </div>
                  <div className="space-y-2 animate-fade-in">
                    <Label htmlFor="maxStipend">Max Stipend (per month)</Label>
                    <Input
                      id="maxStipend"
                      type="number"
                      required
                      value={formData.maxStipend}
                      onChange={(e) => setFormData({ ...formData, maxStipend: e.target.value })}
                      placeholder="e.g., 25000"
                    />
                  </div>
                  <div className="space-y-2 animate-fade-in">
                    <Label htmlFor="minCtc">Min CTC (LPA)</Label>
                    <Input
                      id="minCtc"
                      type="number"
                      required
                      value={formData.minCtc}
                      onChange={(e) => setFormData({ ...formData, minCtc: e.target.value })}
                      placeholder="e.g., 4"
                    />
                  </div>
                  <div className="space-y-2 animate-fade-in">
                    <Label htmlFor="maxCtc">Max CTC (LPA)</Label>
                    <Input
                      id="maxCtc"
                      type="number"
                      required
                      value={formData.maxCtc}
                      onChange={(e) => setFormData({ ...formData, maxCtc: e.target.value })}
                      placeholder="e.g., 6"
                    />
                  </div>
                </>
              )}

              <div className="space-y-2">
                <Label htmlFor="experienceLevel">Experience Level</Label>
                <Select
                  value={formData.experienceLevel}
                  onValueChange={(value) => setFormData({ ...formData, experienceLevel: value, experienceRange: value === "Fresher" ? "" : formData.experienceRange })}
                >
                  <SelectTrigger id="experienceLevel">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Fresher">Fresher</SelectItem>
                    <SelectItem value="Experienced">Experienced</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formData.experienceLevel === "Experienced" && (
                <div className="space-y-2 animate-fade-in">
                  <Label htmlFor="experienceRange">Experience Range</Label>
                  <Select
                    value={formData.experienceRange}
                    onValueChange={(value) => setFormData({ ...formData, experienceRange: value })}
                  >
                    <SelectTrigger id="experienceRange">
                      <SelectValue placeholder="Select range" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1-2 years">1–2 years</SelectItem>
                      <SelectItem value="2-3 years">2–3 years</SelectItem>
                      <SelectItem value="3+ years">3+ years</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="officeLocation">Office Location</Label>
                <Input
                  id="officeLocation"
                  required
                  value={formData.officeLocation}
                  onChange={(e) => setFormData({ ...formData, officeLocation: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="mode">Mode</Label>
                <Select
                  value={formData.mode}
                  onValueChange={(value) => setFormData({ ...formData, mode: value })}
                >
                  <SelectTrigger id="mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="In Office">In Office</SelectItem>
                    <SelectItem value="Hybrid">Hybrid</SelectItem>
                    <SelectItem value="Remote">Remote</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="skillsRequired">Skills Required (comma-separated)</Label>
              <Input
                id="skillsRequired"
                required
                value={formData.skillsRequired}
                onChange={(e) => setFormData({ ...formData, skillsRequired: e.target.value })}
                placeholder="e.g., React, Node.js, TypeScript"
              />
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <Label htmlFor="pocName">POC Name</Label>
                <Input
                  id="pocName"
                  required
                  value={formData.pocName}
                  onChange={(e) => setFormData({ ...formData, pocName: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="pocEmail">POC Email</Label>
                <Input
                  id="pocEmail"
                  type="email"
                  required
                  value={formData.pocEmail}
                  onChange={(e) => setFormData({ ...formData, pocEmail: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="pocMobile">POC Mobile</Label>
                <Input
                  id="pocMobile"
                  type="tel"
                  required
                  value={formData.pocMobile}
                  onChange={(e) => setFormData({ ...formData, pocMobile: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="jd">Job Description</Label>
              <Textarea
                id="jd"
                rows={6}
                value={formData.jd}
                onChange={(e) => setFormData({ ...formData, jd: e.target.value })}
                placeholder="Describe the role, responsibilities, and requirements..."
              />
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Matching Candidates...
                </>
              ) : (
                "Submit Requirement"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default JobForm;