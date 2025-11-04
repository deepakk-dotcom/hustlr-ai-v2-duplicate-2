import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Upload, CheckCircle2, Edit, FileText, Heart, XCircle, Sparkles, AlertCircle, ChevronDown, Building2, Briefcase, Calendar, LogOut, ExternalLink, Handshake } from "lucide-react";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { LocationSearch } from "@/components/LocationSearch";

interface MatchData {
  id: string;
  company_name: string;
  role: string;
  status: string;
  created_at: string;
  match_score: number;
  feedback?: string;
}

interface AIFeedback {
  summary: string;
  suggestions: string[];
}

const StudentProfile = () => {
  const navigate = useNavigate();
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [candidateId, setCandidateId] = useState<string | null>(null);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [activeTab, setActiveTab] = useState("profile");
  const [matches, setMatches] = useState<MatchData[]>([]);
  const [isLoadingMatches, setIsLoadingMatches] = useState(false);
  const [aiFeedback, setAiFeedback] = useState<AIFeedback | null>(null);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [openToWork, setOpenToWork] = useState(true);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    linkedinUrl: "",
    currentLocation: {
      city: "",
      state: "",
      latitude: undefined as number | undefined,
      longitude: undefined as number | undefined,
    },
    preferredRoles: [] as string[],
    preferredLocations: [] as string[],
    currentRoleTitle: "",
    currentExperience: "",
    currentCtc: "",
    noticePeriod: "",
    topSkills: [] as string[],
    jobTypePreference: [] as string[],
    experienceType: "",
    portfolioUrl: "",
    graduationDegree: "",
    graduationCollege: "",
    graduationPercentageCgpa: "",
    postGraduationDegree: "",
    postGraduationCollege: "",
    postGraduationPercentageCgpa: "",
  });

  const matchedCount = matches.length; // Show all matches
  const shortlistedCount = matches.filter(m => m.status === 'shortlisted').length;
  const rejectedCount = matches.filter(m => m.status === 'rejected').length;

  const sidebarItems = [
    { id: "all-jobs", icon: ExternalLink, label: "All Jobs", badge: null, isExternal: true, url: "https://hustlr-ai.lovable.app/" },
    { id: "profile", icon: FileText, label: "My Profile", badge: null },
    { id: "applications", icon: Handshake, label: "Matches", badge: matchedCount.toString() },
    { id: "shortlisted", icon: Heart, label: "Shortlisted", badge: shortlistedCount.toString() },
    { id: "rejected", icon: XCircle, label: "Rejected", badge: rejectedCount.toString() },
    { id: "ai-suggestions", icon: Sparkles, label: "AI Improvement Suggestions", badge: null },
  ];

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (candidateId) {
      fetchMatches();
    }
  }, [candidateId]);

  useEffect(() => {
    if (activeTab === 'ai-suggestions' && candidateId) {
      fetchAIFeedback();
    }
  }, [activeTab, candidateId]);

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

      if (profile?.role !== 'student') {
        toast({
          title: "Access denied",
          description: "Student account required.",
          variant: "destructive"
        });
        await supabase.auth.signOut();
        navigate("/login");
        return;
      }

      // Load existing candidate data if exists
      const { data: existingCandidate } = await supabase
        .from('candidates')
        .select('*')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (existingCandidate) {
        setCandidateId(existingCandidate.id);
        setOpenToWork(existingCandidate.open_to_work ?? true);
        setFormData({
          ...formData,
          name: existingCandidate.name || "",
          email: existingCandidate.email || "",
          phone: existingCandidate.phone || "",
          linkedinUrl: existingCandidate.linkedin_url || "",
          currentCtc: existingCandidate.current_ctc || "",
          // Load other fields...
        });
        setIsSubmitted(true);
      }

      setIsAuthChecking(false);
    } catch (error) {
      navigate("/login");
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast({
      title: "Logged out",
      description: "You have been logged out successfully."
    });
    navigate("/login");
  };

  const fetchMatches = async () => {
    if (!candidateId) return;
    
    setIsLoadingMatches(true);
    try {
      const { data, error } = await supabase
        .from('candidate_matches')
        .select(`
          id,
          status,
          created_at,
          match_score,
          feedback,
          job_requirement_id,
          job_requirements (
            company_name,
            role
          )
        `)
        .eq('candidate_id', candidateId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedMatches = data?.map((match: any) => ({
        id: match.id,
        company_name: match.job_requirements?.company_name || 'Unknown Company',
        role: match.job_requirements?.role || 'Unknown Role',
        status: match.status,
        created_at: match.created_at,
        match_score: match.match_score,
        feedback: match.feedback
      })) || [];

      setMatches(formattedMatches);
    } catch (error) {
      console.error('Error fetching matches:', error);
      toast({
        title: "Error",
        description: "Failed to load matches. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingMatches(false);
    }
  };

  const fetchAIFeedback = async () => {
    if (!candidateId) return;
    
    setIsLoadingAI(true);
    try {
      const rejectedMatches = matches.filter(m => m.status === 'rejected' && m.feedback);
      const feedbacks = rejectedMatches.map(m => m.feedback).filter(Boolean);

      const { data, error } = await supabase.functions.invoke('analyze-feedback', {
        body: { feedbacks }
      });

      if (error) throw error;

      setAiFeedback(data);
    } catch (error) {
      console.error('Error fetching AI feedback:', error);
      toast({
        title: "Error",
        description: "Failed to generate AI suggestions. Please try again.",
        variant: "destructive",
      });
      setAiFeedback({
        summary: "Unable to generate suggestions at this time.",
        suggestions: []
      });
    } finally {
      setIsLoadingAI(false);
    }
  };

  const handleInputChange = (field: string, value: string | string[] | { city: string; state: string; latitude?: number; longitude?: number; }) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleMultiSelectToggle = (field: string, value: string) => {
    setFormData(prev => {
      const currentValues = prev[field as keyof typeof formData] as string[];
      const newValues = currentValues.includes(value)
        ? currentValues.filter(v => v !== value)
        : [...currentValues, value];
      return { ...prev, [field]: newValues };
    });
  };

  const cities = [
    "Bangalore", "Mumbai", "Delhi NCR", "Hyderabad", "Chennai", "Pune", 
    "Kolkata", "Ahmedabad", "Jaipur", "Lucknow", "Chandigarh", "Kochi"
  ];

  const roles = ["SEO", "SMM", "PM", "DMG"];
  
  const jobLocations = ["Bangalore", "Mumbai", "Delhi NCR", "Hyderabad", "Chennai", "Kolkata", "Ahmedabad", "Pune"];
  
  const digitalMarketingSkills = [
    "Keyword Research", "Google Analytics", "Social Media Ads", "Content Creation",
    "Email Marketing", "SEO", "SEM", "Campaign Management", "PPC", "Facebook Ads",
    "Instagram Marketing", "LinkedIn Marketing", "Google Ads", "Content Strategy",
    "Marketing Automation", "Conversion Optimization"
  ];

  const jobTypes = ["Fulltime", "Internship", "Fulltime after Probation"];
  
  const experienceTypes = ["Fresher", "Switcher", "Experienced"];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Resume must be less than 5MB",
          variant: "destructive",
        });
        return;
      }
      setResumeFile(file);
    }
  };

  const handleEdit = () => {
    setIsSubmitted(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Validate required fields
      if (!formData.name || !formData.email || !formData.phone || 
          !formData.currentLocation.city || !formData.currentLocation.state ||
          formData.preferredRoles.length === 0 || 
          formData.preferredLocations.length === 0 ||
          formData.topSkills.length === 0 || formData.jobTypePreference.length === 0 ||
          !formData.experienceType || !resumeFile || !formData.portfolioUrl ||
          !formData.graduationDegree || !formData.graduationCollege || !formData.graduationPercentageCgpa) {
        toast({
          title: "Missing required fields",
          description: "Please fill in all required fields (Post Graduation is optional)",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      // Validate experience-related fields for non-freshers
      if (formData.experienceType !== "Fresher") {
        if (!formData.currentRoleTitle || !formData.currentExperience || !formData.currentCtc || !formData.noticePeriod) {
          toast({
            title: "Missing required fields",
            description: "Please fill in Current Role, Current Experience, Current CTC, and Notice Period",
            variant: "destructive",
          });
          setIsSubmitting(false);
          return;
        }
      }

      // Validate top skills limit
      if (formData.topSkills.length > 5) {
        toast({
          title: "Too many skills selected",
          description: "Please select up to 5 top skills only",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      let resumeUrl = "";

      // Upload resume if provided (new file)
      if (resumeFile) {
        const fileExt = resumeFile.name.split(".").pop();
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("resumes")
          .upload(filePath, resumeFile);

        if (uploadError) {
          console.error("Resume upload error:", uploadError);
          toast({
            title: "Upload failed",
            description: "Failed to upload resume. Please try again.",
            variant: "destructive",
          });
          setIsSubmitting(false);
          return;
        }

        const { data: urlData } = supabase.storage
          .from("resumes")
          .getPublicUrl(filePath);

        resumeUrl = urlData.publicUrl;
      }

      // Get current user
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({
          title: "Authentication required",
          description: "Please login to continue",
          variant: "destructive",
        });
        navigate("/login");
        return;
      }

      const candidateData: any = {
        user_id: session.user.id,
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        linkedin_url: formData.linkedinUrl || null,
        current_location: `${formData.currentLocation.city}, ${formData.currentLocation.state}`,
        current_city: formData.currentLocation.city,
        current_state: formData.currentLocation.state,
        current_latitude: formData.currentLocation.latitude || null,
        current_longitude: formData.currentLocation.longitude || null,
        preferred_roles: formData.preferredRoles,
        preferred_locations: formData.preferredLocations,
        current_role_title: formData.experienceType !== "Fresher" ? formData.currentRoleTitle : null,
        current_experience: formData.experienceType !== "Fresher" ? formData.currentExperience : null,
        current_ctc: formData.experienceType !== "Fresher" ? formData.currentCtc : null,
        notice_period: formData.experienceType !== "Fresher" && formData.noticePeriod ? parseInt(formData.noticePeriod) : null,
        skills: formData.topSkills,
        job_type_preference: formData.jobTypePreference.join(", "),
        experience_type: formData.experienceType,
        portfolio_url: formData.portfolioUrl,
        graduation_degree: formData.graduationDegree,
        graduation_college: formData.graduationCollege,
        graduation_percentage_cgpa: parseFloat(formData.graduationPercentageCgpa),
        post_graduation_degree: formData.postGraduationDegree || null,
        post_graduation_college: formData.postGraduationCollege || null,
        post_graduation_percentage_cgpa: formData.postGraduationPercentageCgpa ? parseFloat(formData.postGraduationPercentageCgpa) : null,
        open_to_work: openToWork,
      };

      // Add resume URL only if new file was uploaded
      if (resumeUrl) {
        candidateData.resume_url = resumeUrl;
      }

      if (candidateId) {
        // Update existing record
        const { error: updateError } = await supabase
          .from("candidates")
          .update(candidateData)
          .eq("id", candidateId);

        if (updateError) {
          console.error("Database error:", updateError);
          toast({
            title: "Update failed",
            description: "Failed to update your profile. Please try again.",
            variant: "destructive",
          });
          setIsSubmitting(false);
          return;
        }

        toast({
          title: "Profile updated successfully!",
          description: "Your profile has been updated.",
        });
      } else {
        // Insert new record
        const { data: insertData, error: insertError } = await supabase
          .from("candidates")
          .insert(candidateData)
          .select()
          .single();

        if (insertError) {
          console.error("Database error:", insertError);
          toast({
            title: "Submission failed",
            description: "Failed to save your profile. Please try again.",
            variant: "destructive",
          });
          setIsSubmitting(false);
          return;
        }

        if (insertData) {
          setCandidateId(insertData.id);
        }

        toast({
          title: "Profile created successfully!",
          description: "Your profile has been saved and is ready for AI matching.",
        });
      }

      setIsSubmitted(true);
      setResumeFile(null);

    } catch (error) {
      console.error("Error submitting form:", error);
      toast({
        title: "Error",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenToWorkToggle = async (checked: boolean) => {
    if (!candidateId) return;
    
    console.log('🔄 Toggling Open to Work status:', { candidateId, newStatus: checked });
    setOpenToWork(checked);
    
    try {
      const { error } = await supabase
        .from('candidates')
        .update({ open_to_work: checked })
        .eq('id', candidateId);

      if (error) {
        console.error('❌ Error updating work status:', error);
        throw error;
      }

      console.log('✅ Successfully updated open_to_work to:', checked);

      toast({
        title: checked ? "Status Updated" : "Status Updated",
        description: checked 
          ? "You are now visible to recruiters for job matching" 
          : "You have opted out of job matching",
      });
    } catch (error) {
      console.error('Error updating work status:', error);
      setOpenToWork(!checked); // Revert on error
      toast({
        title: "Error",
        description: "Failed to update status. Please try again.",
        variant: "destructive",
      });
    }
  };

  const renderSuccessView = () => (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <div className="bg-accent/10 rounded-full p-6 mb-6">
        <CheckCircle2 className="h-16 w-16 text-accent" />
      </div>
      <h2 className="text-3xl font-bold text-foreground mb-3">Successfully Submitted!</h2>
      <p className="text-muted-foreground text-center max-w-md mb-8">
        Your profile has been saved and is ready for AI matching with exciting opportunities.
      </p>
      
      {/* Open to Work Toggle */}
      <Card className="w-full max-w-3xl mb-8 border-border/50">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="open-to-work-status" className="text-base font-semibold cursor-pointer">
                Open to Work
              </Label>
              <p className="text-sm text-muted-foreground">
                {openToWork 
                  ? "Your profile is visible to recruiters for job matching" 
                  : "You have opted out of job matching"}
              </p>
            </div>
            <Switch
              id="open-to-work-status"
              checked={openToWork}
              onCheckedChange={handleOpenToWorkToggle}
            />
          </div>
        </CardContent>
      </Card>
      
      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-3xl mb-8">
        <Card className="border-border/50 bg-card/50 hover:bg-card transition-colors">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Matches</p>
                <p className="text-4xl font-bold text-accent">{matchedCount}</p>
              </div>
              <Handshake className="h-10 w-10 text-accent/30" />
            </div>
            <p className="text-xs text-muted-foreground mt-3">Companies matched by AI</p>
          </CardContent>
        </Card>

        <Card className="border-border/50 bg-card/50 hover:bg-card transition-colors">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Shortlisted</p>
                <p className="text-4xl font-bold text-green-500">{shortlistedCount}</p>
              </div>
              <Heart className="h-10 w-10 text-green-500/30" />
            </div>
            <p className="text-xs text-muted-foreground mt-3">Shortlisted by recruiters</p>
          </CardContent>
        </Card>

        <Card className="border-border/50 bg-card/50 hover:bg-card transition-colors">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Rejected</p>
                <p className="text-4xl font-bold text-destructive">{rejectedCount}</p>
              </div>
              <XCircle className="h-10 w-10 text-destructive/30" />
            </div>
            <p className="text-xs text-muted-foreground mt-3">Rejected by recruiters</p>
          </CardContent>
        </Card>
      </div>

      <Button
        onClick={handleEdit}
        className="bg-primary hover:bg-primary/90 text-white font-semibold px-8 py-6 text-lg"
      >
        <Edit className="mr-2 h-5 w-5" />
        Edit Profile
      </Button>
    </div>
  );

  const renderMultiSelect = (
    label: string,
    field: string,
    options: string[],
    placeholder: string,
    limit?: number
  ) => {
    const selectedValues = formData[field as keyof typeof formData] as string[];
    return (
      <div className="space-y-2">
        <Label>{label} *</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="w-full justify-between text-left font-normal"
            >
              <span className="truncate">
                {selectedValues.length > 0
                  ? selectedValues.join(", ")
                  : placeholder}
              </span>
              <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-full p-0 bg-background" align="start">
            <div className="max-h-64 overflow-y-auto p-4 space-y-2">
              {options.map((option) => {
                const isSelected = selectedValues.includes(option);
                const isDisabled = limit && selectedValues.length >= limit && !isSelected;
                return (
                  <div key={option} className="flex items-center space-x-2">
                    <Checkbox
                      id={`${field}-${option}`}
                      checked={isSelected}
                      disabled={isDisabled}
                      onCheckedChange={() => handleMultiSelectToggle(field, option)}
                    />
                    <label
                      htmlFor={`${field}-${option}`}
                      className={cn(
                        "text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer",
                        isDisabled && "opacity-50"
                      )}
                    >
                      {option}
                    </label>
                  </div>
                );
              })}
            </div>
            {limit && (
              <div className="border-t p-2 text-xs text-muted-foreground">
                Selected: {selectedValues.length}/{limit}
              </div>
            )}
                  </PopoverContent>
                </Popover>
                <p className="text-xs text-muted-foreground mt-1">
                  You can select multiple options{limit ? ` (max ${limit})` : ''}
                </p>
              </div>
    );
  };

  const renderProfileForm = () => (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Basic Details */}
      <Card>
        <CardHeader>
          <h3 className="text-xl font-semibold text-foreground">Basic Details</h3>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                placeholder="John Doe"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Mobile *</Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => handleInputChange("phone", e.target.value)}
                placeholder="+91 9876543210"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                placeholder="john@example.com"
                required
              />
            </div>

            <LocationSearch
              value={formData.currentLocation}
              onChange={(location) => handleInputChange("currentLocation", location)}
              required
            />
          </div>

          {renderMultiSelect(
            "Preferred Roles",
            "preferredRoles",
            roles,
            "Select preferred roles"
          )}

          <div>
            {renderMultiSelect(
              "Preferred Locations",
              "preferredLocations",
              jobLocations,
              "Select preferred locations"
            )}
            {formData.preferredLocations.length > 0 && formData.preferredLocations.length < 2 && (
              <Alert className="mt-2 border-orange-500/50 bg-orange-500/10">
                <AlertCircle className="h-4 w-4 text-orange-500" />
                <AlertDescription className="text-orange-500">
                  Fewer preferred locations may result in fewer matches
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Professional Details */}
      <Card>
        <CardHeader>
          <h3 className="text-xl font-semibold text-foreground">Professional Details</h3>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="experienceType">Experience Type *</Label>
            <Select value={formData.experienceType} onValueChange={(value) => handleInputChange("experienceType", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select experience type" />
              </SelectTrigger>
              <SelectContent className="bg-background z-50">
                {experienceTypes.map(type => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {formData.experienceType && formData.experienceType !== "Fresher" && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="currentRoleTitle">Current Role *</Label>
                  <Input
                    id="currentRoleTitle"
                    value={formData.currentRoleTitle}
                    onChange={(e) => handleInputChange("currentRoleTitle", e.target.value)}
                    placeholder="e.g., Digital Marketing Executive"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="currentExperience">Current Experience *</Label>
                  <Select value={formData.currentExperience} onValueChange={(value) => handleInputChange("currentExperience", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select experience range" />
                    </SelectTrigger>
                    <SelectContent className="bg-background z-50">
                      <SelectItem value="0-1">0-1 years</SelectItem>
                      <SelectItem value="1-2">1-2 years</SelectItem>
                      <SelectItem value="2-3">2-3 years</SelectItem>
                      <SelectItem value="3-4">3-4 years</SelectItem>
                      <SelectItem value="4+">4+ years</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="currentCtc">Current CTC *</Label>
                <Select value={formData.currentCtc} onValueChange={(value) => handleInputChange("currentCtc", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select current CTC" />
                  </SelectTrigger>
                  <SelectContent className="bg-background z-50">
                    <SelectItem value="0-2 LPA">0-2 LPA</SelectItem>
                    <SelectItem value="2-3 LPA">2-3 LPA</SelectItem>
                    <SelectItem value="3-4 LPA">3-4 LPA</SelectItem>
                    <SelectItem value="4-5 LPA">4-5 LPA</SelectItem>
                    <SelectItem value="5-6 LPA">5-6 LPA</SelectItem>
                    <SelectItem value="6-7 LPA">6-7 LPA</SelectItem>
                    <SelectItem value="7 LPA+">7 LPA+</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="noticePeriod">Notice Period (days) *</Label>
                <Input
                  id="noticePeriod"
                  type="number"
                  value={formData.noticePeriod}
                  onChange={(e) => handleInputChange("noticePeriod", e.target.value)}
                  placeholder="e.g., 30"
                  required
                />
              </div>
            </>
          )}

          {renderMultiSelect(
            "Top Skills (Select up to 5)",
            "topSkills",
            digitalMarketingSkills,
            "Select your top skills",
            5
          )}

          {renderMultiSelect(
            "Job Type Preference",
            "jobTypePreference",
            jobTypes,
            "Select job types"
          )}

          <div className="space-y-2">
            <Label htmlFor="resume">Resume Upload *</Label>
            <div className="flex items-center gap-4">
              <Input
                id="resume"
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileChange}
                className="cursor-pointer"
                required={!candidateId}
              />
              {resumeFile && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-accent" />
                  {resumeFile.name}
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground">PDF, DOC, or DOCX (Max 5MB)</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="portfolioUrl">Portfolio URL *</Label>
            <Input
              id="portfolioUrl"
              type="url"
              value={formData.portfolioUrl}
              onChange={(e) => handleInputChange("portfolioUrl", e.target.value)}
              placeholder="https://yourportfolio.com"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="linkedinUrl">LinkedIn URL</Label>
            <Input
              id="linkedinUrl"
              type="url"
              value={formData.linkedinUrl}
              onChange={(e) => handleInputChange("linkedinUrl", e.target.value)}
              placeholder="https://linkedin.com/in/yourprofile"
            />
          </div>
        </CardContent>
      </Card>

      {/* Education Details */}
      <Card>
        <CardHeader>
          <h3 className="text-xl font-semibold text-foreground">Education Details</h3>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Graduation Section */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold text-foreground">Graduation</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="graduationDegree">Degree *</Label>
                <Input
                  id="graduationDegree"
                  value={formData.graduationDegree}
                  onChange={(e) => handleInputChange("graduationDegree", e.target.value)}
                  placeholder="e.g., B.Tech, BBA, B.Com"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="graduationCollege">College / University *</Label>
                <Input
                  id="graduationCollege"
                  value={formData.graduationCollege}
                  onChange={(e) => handleInputChange("graduationCollege", e.target.value)}
                  placeholder="e.g., ABC University"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="graduationPercentageCgpa">Percentage / CGPA *</Label>
              <Input
                id="graduationPercentageCgpa"
                type="number"
                step="0.01"
                value={formData.graduationPercentageCgpa}
                onChange={(e) => handleInputChange("graduationPercentageCgpa", e.target.value)}
                placeholder="e.g., 85.5 or 8.5"
                required
              />
            </div>
          </div>

          {/* Post Graduation Section */}
          <div className="space-y-4 pt-4 border-t">
            <h4 className="text-lg font-semibold text-foreground">Post Graduation (Optional)</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="postGraduationDegree">Degree</Label>
                <Input
                  id="postGraduationDegree"
                  value={formData.postGraduationDegree}
                  onChange={(e) => handleInputChange("postGraduationDegree", e.target.value)}
                  placeholder="e.g., MBA, M.Tech, M.Com"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="postGraduationCollege">College / University</Label>
                <Input
                  id="postGraduationCollege"
                  value={formData.postGraduationCollege}
                  onChange={(e) => handleInputChange("postGraduationCollege", e.target.value)}
                  placeholder="e.g., XYZ University"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="postGraduationPercentageCgpa">Percentage / CGPA</Label>
              <Input
                id="postGraduationPercentageCgpa"
                type="number"
                step="0.01"
                value={formData.postGraduationPercentageCgpa}
                onChange={(e) => handleInputChange("postGraduationPercentageCgpa", e.target.value)}
                placeholder="e.g., 85.5 or 8.5"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Button
        type="submit"
        className="w-full bg-primary hover:bg-primary/90 text-white font-semibold py-6 text-lg transition-all"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            {candidateId ? "Updating..." : "Submitting..."}
          </>
        ) : (
          <>
            <Upload className="mr-2 h-5 w-5" />
            {candidateId ? "Update Profile" : "Submit Profile"}
          </>
        )}
      </Button>
    </form>
  );

  const renderMatchItem = (match: MatchData) => {
    const statusColors = {
      pending: 'bg-info/10 text-info border-info/20',
      matched: 'bg-info/10 text-info border-info/20',
      shortlisted: 'bg-success/10 text-success border-success/20',
      rejected: 'bg-destructive/10 text-destructive border-destructive/20'
    };

    const statusLabels = {
      pending: 'Pending',
      matched: 'Pending',
      shortlisted: 'Shortlisted',
      rejected: 'Rejected'
    };

    return (
      <Card key={match.id} className="hover:shadow-md transition-shadow">
        <CardContent className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 space-y-3">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 p-2 rounded-lg">
                  <Building2 className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground text-lg">{match.company_name}</h3>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                    <Briefcase className="h-4 w-4" />
                    <span>{match.role}</span>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  <span>{new Date(match.created_at).toLocaleDateString()}</span>
                </div>
                {match.match_score && (
                  <div className="flex items-center gap-1">
                    <Sparkles className="h-4 w-4" />
                    <span>{Math.round(match.match_score)}% match</span>
                  </div>
                )}
              </div>

              {match.feedback && match.status === 'rejected' && (
                <div className="mt-3 p-3 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    <span className="font-semibold text-foreground">Feedback:</span> {match.feedback}
                  </p>
                </div>
              )}
            </div>

            <div className={cn(
              "px-3 py-1 rounded-full text-xs font-medium border",
              statusColors[match.status as keyof typeof statusColors]
            )}>
              {statusLabels[match.status as keyof typeof statusLabels]}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderMatchesView = (status: string) => {
    const filteredMatches = status === 'all' 
      ? matches // Show all matches regardless of status
      : matches.filter(m => m.status === status);

    if (isLoadingMatches) {
      return (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      );
    }

    if (!candidateId) {
      return (
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <div className="bg-muted rounded-full p-6 mb-6">
            <AlertCircle className="h-16 w-16 text-muted-foreground" />
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-3">Complete Your Profile</h2>
          <p className="text-muted-foreground text-center max-w-md">
            Please submit your profile first to see your matches.
          </p>
        </div>
      );
    }

    if (filteredMatches.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <div className="bg-muted rounded-full p-6 mb-6">
            <FileText className="h-16 w-16 text-muted-foreground" />
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-3">No Matches Yet</h2>
          <p className="text-muted-foreground text-center max-w-md">
            Your profile will be matched with opportunities soon. Check back later!
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-foreground">
            {status === 'all' ? 'All Matches' : status === 'shortlisted' ? 'Shortlisted' : 'Rejected'}
          </h2>
          <span className="text-sm text-muted-foreground">{filteredMatches.length} total</span>
        </div>
        {filteredMatches.map(renderMatchItem)}
      </div>
    );
  };

  const renderAISuggestions = () => {
    if (isLoadingAI) {
      return (
        <div className="flex flex-col items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
          <p className="text-muted-foreground">Analyzing feedback...</p>
        </div>
      );
    }

    if (!candidateId) {
      return (
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <div className="bg-muted rounded-full p-6 mb-6">
            <AlertCircle className="h-16 w-16 text-muted-foreground" />
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-3">Complete Your Profile</h2>
          <p className="text-muted-foreground text-center max-w-md">
            Please submit your profile first to receive AI-powered suggestions.
          </p>
        </div>
      );
    }

    const rejectedWithFeedback = matches.filter(m => m.status === 'rejected' && m.feedback);

    if (rejectedWithFeedback.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <div className="bg-primary/10 rounded-full p-6 mb-6">
            <Sparkles className="h-16 w-16 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-3">No Feedback Yet</h2>
          <p className="text-muted-foreground text-center max-w-md">
            Once you receive feedback from recruiters, our AI will analyze it and provide personalized improvement suggestions.
          </p>
        </div>
      );
    }

    if (!aiFeedback) {
      return (
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <Button onClick={fetchAIFeedback} className="bg-primary hover:bg-primary/90">
            <Sparkles className="mr-2 h-5 w-5" />
            Generate AI Suggestions
          </Button>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-primary/10 p-3 rounded-lg">
            <Sparkles className="h-6 w-6 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-foreground">AI Improvement Suggestions</h2>
        </div>

        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="text-lg">Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground leading-relaxed">{aiFeedback.summary}</p>
          </CardContent>
        </Card>

        {aiFeedback.suggestions.length > 0 && (
          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle className="text-lg">Actionable Steps</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {aiFeedback.suggestions.map((suggestion, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <div className="bg-accent/10 text-accent rounded-full w-6 h-6 flex items-center justify-center text-sm font-semibold mt-0.5">
                      {index + 1}
                    </div>
                    <p className="text-muted-foreground flex-1">{suggestion}</p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        <div className="flex justify-center pt-4">
          <Button 
            onClick={fetchAIFeedback} 
            variant="outline"
            className="border-primary text-primary hover:bg-primary/10"
          >
            <Sparkles className="mr-2 h-4 w-4" />
            Refresh Suggestions
          </Button>
        </div>
      </div>
    );
  };

  if (isAuthChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto" />
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex w-full bg-background">
      {/* Left Sidebar */}
      <aside className="w-64 bg-card border-r border-border flex flex-col">
        <div className="p-6 border-b border-border">
          <h2 className="text-xl font-bold text-foreground">
            <span className="text-primary">Student</span> Portal
          </h2>
          <p className="text-sm text-muted-foreground mt-1">Manage your profile</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.isExternal && item.url) {
                    window.open(item.url, '_blank', 'noopener,noreferrer');
                  } else {
                    setActiveTab(item.id);
                  }
                }}
                className={cn(
                  "group w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg transition-all text-left",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "text-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5" />
                  <span className="font-medium text-sm">{item.label}</span>
                </div>
                {item.badge !== null && (
                  <span className={cn(
                    "text-xs px-2 py-0.5 rounded-full transition-colors",
                    isActive 
                      ? "bg-primary-foreground/20" 
                      : "bg-muted group-hover:text-accent"
                  )}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border space-y-2">
          <Button
            variant="outline"
            className="w-full"
            onClick={handleLogout}
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
          <p className="text-xs text-muted-foreground text-center">
            Powered by Hustlr AI
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="container mx-auto py-8 px-4 max-w-4xl">
          {activeTab === "profile" && (
            <Card className="border-primary/20 shadow-lg">
              <CardHeader className="space-y-2 bg-gradient-to-r from-primary/5 to-transparent">
                <CardTitle className="text-3xl font-bold text-primary">Student Profile</CardTitle>
                <CardDescription className="text-base">
                  Complete your profile to get matched with exciting opportunities by our AI-powered recruiting platform.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {isSubmitted ? renderSuccessView() : renderProfileForm()}
              </CardContent>
            </Card>
          )}

          {activeTab === "applications" && (
            <Card className="border-border shadow-lg">
              <CardContent className="pt-6">
                {renderMatchesView('all')}
              </CardContent>
            </Card>
          )}

          {activeTab === "shortlisted" && (
            <Card className="border-border shadow-lg">
              <CardContent className="pt-6">
                {renderMatchesView('shortlisted')}
              </CardContent>
            </Card>
          )}

          {activeTab === "rejected" && (
            <Card className="border-border shadow-lg">
              <CardContent className="pt-6">
                {renderMatchesView('rejected')}
              </CardContent>
            </Card>
          )}

          {activeTab === "ai-suggestions" && (
            <Card className="border-border shadow-lg">
              <CardContent className="pt-6">
                {renderAISuggestions()}
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
};

export default StudentProfile;