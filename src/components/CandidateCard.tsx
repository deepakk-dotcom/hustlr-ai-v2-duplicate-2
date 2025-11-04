import { useState } from "react";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Heart, X, MessageSquare, Download, Linkedin, Globe, MapPin, Sparkles, Info } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface CandidateCardProps {
  candidate: any;
  match: any;
  onUpdate: () => void;
}

const CandidateCard = ({ candidate, match, onUpdate }: CandidateCardProps) => {
  const [showFeedback, setShowFeedback] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [showAiSummary, setShowAiSummary] = useState(false);
  const [feedback, setFeedback] = useState(match.feedback || "");
  const [rejectionFeedback, setRejectionFeedback] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleStatusUpdate = async (newStatus: string) => {
    try {
      const { error } = await supabase
        .from("candidate_matches")
        .update({ status: newStatus })
        .eq("id", match.id);

      if (error) throw error;

      toast.success(
        newStatus === "shortlisted" ? "Candidate shortlisted!" : "Candidate rejected"
      );
      onUpdate();
    } catch (error: any) {
      toast.error(error.message || "Failed to update status");
    }
  };

  const handleRejectClick = () => {
    setShowRejectDialog(true);
    setRejectionFeedback("");
  };

  const handleRejectConfirm = async () => {
    if (!rejectionFeedback.trim()) {
      toast.error("Feedback is required to reject a candidate");
      return;
    }

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("candidate_matches")
        .update({ 
          status: "rejected",
          feedback: rejectionFeedback
        })
        .eq("id", match.id);

      if (error) throw error;

      toast.success("Candidate rejected");
      setShowRejectDialog(false);
      setRejectionFeedback("");
      onUpdate();
    } catch (error: any) {
      toast.error(error.message || "Failed to reject candidate");
    } finally {
      setIsSaving(false);
    }
  };

  const handleFeedbackSave = async () => {
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("candidate_matches")
        .update({ feedback })
        .eq("id", match.id);

      if (error) throw error;

      toast.success("Feedback saved!");
      setShowFeedback(false);
      onUpdate();
    } catch (error: any) {
      toast.error(error.message || "Failed to save feedback");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow h-full flex flex-col">
      <CardContent className="p-4 flex-1">
        <div className="flex justify-between items-start mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold text-foreground truncate">{candidate.name}</h3>
            <div className="flex items-center gap-1 mt-1 text-muted-foreground">
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="text-xs truncate">{candidate.current_location}</span>
            </div>
          </div>
          <Badge variant="secondary" className="text-sm font-semibold ml-2 shrink-0">
            {match.match_score}%
          </Badge>
        </div>

        {candidate.preferred_locations && candidate.preferred_locations.length > 0 && (
          <div className="mb-3 text-xs text-muted-foreground">
            <span className="font-medium">Preferred:</span>{" "}
            {candidate.preferred_locations.slice(0, 2).join(", ")}
            {candidate.preferred_locations.length > 2 && " +more"}
          </div>
        )}

        {match.ai_match_summary && (
          <div className="mb-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAiSummary(!showAiSummary)}
              className="w-full justify-start gap-2 h-auto p-2 text-xs"
            >
              <Sparkles className="h-3 w-3 text-primary shrink-0" />
              <span className="truncate">Why this candidate?</span>
            </Button>
            {showAiSummary && (
              <div className="mt-2 p-2 bg-muted/50 rounded text-xs text-foreground leading-relaxed">
                {match.ai_match_summary.split('\n').slice(0, 4).join('\n')}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-1 mb-3">
          {candidate.skills?.slice(0, 3).map((skill: string, index: number) => (
            <Badge key={index} variant="outline" className="text-xs">
              {skill}
            </Badge>
          ))}
          {candidate.skills?.length > 3 && (
            <Badge variant="outline" className="text-xs">+{candidate.skills.length - 3}</Badge>
          )}
        </div>

        {showFeedback && (
          <div className="space-y-2 mb-4">
            <Textarea
              placeholder="Add your feedback about this candidate..."
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={3}
            />
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handleFeedbackSave}
                disabled={isSaving}
              >
                Save Feedback
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowFeedback(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {!showFeedback && match.feedback && (
          <div className="p-3 bg-muted rounded-lg mb-4">
            <p className="text-sm text-muted-foreground italic">{match.feedback}</p>
          </div>
        )}
      </CardContent>

      <CardFooter className="bg-muted/30 p-3 flex gap-2 mt-auto">
        {match.status !== "shortlisted" && (
          <Button
            onClick={() => handleStatusUpdate("shortlisted")}
            className="flex-1"
            size="sm"
          >
            <Heart className="w-3 h-3 mr-1" />
            <span className="text-xs">Shortlist</span>
          </Button>
        )}
        {match.status !== "rejected" && (
          <Button
            variant="destructive"
            onClick={handleRejectClick}
            className="flex-1"
            size="sm"
          >
            <X className="w-3 h-3 mr-1" />
            <span className="text-xs">Reject</span>
          </Button>
        )}
        <Button
          variant="outline"
          onClick={() => setShowFeedback(!showFeedback)}
          size="sm"
        >
          <MessageSquare className="w-3 h-3" />
        </Button>
      </CardFooter>

      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Candidate</DialogTitle>
            <DialogDescription>
              Please provide feedback explaining why you're rejecting {candidate.name}. This is mandatory.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="Enter your feedback (required)..."
            value={rejectionFeedback}
            onChange={(e) => setRejectionFeedback(e.target.value)}
            rows={4}
            className="mt-2"
          />
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowRejectDialog(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleRejectConfirm}
              disabled={isSaving || !rejectionFeedback.trim()}
            >
              {isSaving ? "Rejecting..." : "Reject Candidate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </Card>
  );
};

export default CandidateCard;