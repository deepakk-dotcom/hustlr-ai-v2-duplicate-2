import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Helper function to fetch resume text from Supabase Storage
async function fetchResumeText(supabaseClient: any, resumeUrl: string): Promise<string> {
  try {
    if (!resumeUrl) return '';
    
    // Extract bucket and path from resume URL
    const urlParts = resumeUrl.split('/storage/v1/object/public/');
    if (urlParts.length < 2) return '';
    
    const [bucket, ...pathParts] = urlParts[1].split('/');
    const filePath = pathParts.join('/');
    
    // Download the file
    const { data, error } = await supabaseClient.storage
      .from(bucket)
      .download(filePath);
    
    if (error) {
      console.error('Error downloading resume:', error);
      return '';
    }
    
    // For now, we'll return a placeholder since PDF parsing requires additional libraries
    // In a production environment, you'd use a PDF parsing library here
    return '[Resume content available - PDF parsing to be implemented]';
  } catch (error) {
    console.error('Error fetching resume:', error);
    return '';
  }
}

// Helper function to analyze LinkedIn profile
async function analyzeLinkedIn(linkedinUrl: string): Promise<string> {
  if (!linkedinUrl) return '';
  try {
    // Basic LinkedIn URL validation and extraction
    // In production, you might use a scraping service or API
    return `LinkedIn profile available at: ${linkedinUrl}`;
  } catch (error) {
    console.error('Error analyzing LinkedIn:', error);
    return '';
  }
}

// Helper function to analyze portfolio
async function analyzePortfolio(portfolioUrl: string): Promise<string> {
  if (!portfolioUrl) return '';
  try {
    // Basic portfolio URL validation
    // In production, you might fetch and analyze the portfolio content
    return `Portfolio available at: ${portfolioUrl}`;
  } catch (error) {
    console.error('Error analyzing portfolio:', error);
    return '';
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { jobRequirementId, forceRegenerate = false } = await req.json();
    
    console.log('Starting enhanced AI candidate matching for job:', jobRequirementId);
    
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Fetch job requirement
    const { data: jobReq, error: jobError } = await supabaseClient
      .from('job_requirements')
      .select('*')
      .eq('id', jobRequirementId)
      .single();

    if (jobError) {
      console.error('Error fetching job requirement:', jobError);
      throw new Error('Job requirement not found');
    }

    // Fetch all candidates that are open to work
    const { data: candidates, error: candidatesError } = await supabaseClient
      .from('candidates')
      .select('*')
      .eq('open_to_work', true);

    if (candidatesError) {
      console.error('Error fetching candidates:', candidatesError);
      throw new Error('Failed to fetch candidates');
    }

    console.log(`Found ${candidates?.length || 0} candidates to match (open to work only)`);
    
    // Log all candidate IDs for debugging
    const allCandidateIds = candidates?.map(c => c.id) || [];
    console.log('Available candidate IDs:', JSON.stringify(allCandidateIds));

    // Check for existing matches with AI summaries (caching)
    if (!forceRegenerate) {
      const { data: existingMatches } = await supabaseClient
        .from('candidate_matches')
        .select('candidate_id, ai_match_summary')
        .eq('job_requirement_id', jobRequirementId)
        .not('ai_match_summary', 'is', null);

      if (existingMatches && existingMatches.length > 0) {
        console.log(`Found ${existingMatches.length} cached matches with AI summaries - skipping regeneration`);
        return new Response(
          JSON.stringify({ 
            success: true, 
            matchCount: existingMatches.length,
            cached: true 
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Use OpenAI to match candidates with enhanced analysis
    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openAIApiKey) {
      throw new Error('OpenAI API key not configured');
    }

    // Enhanced candidate analysis with document fetching
    const candidateProfiles = await Promise.all(
      candidates.map(async (candidate) => {
        const resumeAnalysis = await fetchResumeText(supabaseClient, candidate.resume_url);
        const linkedinAnalysis = await analyzeLinkedIn(candidate.linkedin_url);
        const portfolioAnalysis = await analyzePortfolio(candidate.portfolio_url);
        
        return {
          id: candidate.id,
          name: candidate.name,
          email: candidate.email,
          phone: candidate.phone,
          skills: candidate.skills || [],
          currentRole: candidate.current_role_title,
          currentCtc: candidate.current_ctc,
          currentLocation: candidate.current_location,
          jobPreference: candidate.job_type_preference,
          graduationDegree: candidate.graduation_degree,
          graduationCollege: candidate.graduation_college,
          postGraduation: candidate.post_graduation_degree,
          resumeAnalysis,
          linkedinAnalysis,
          portfolioAnalysis,
        };
      })
    );

    // Demo candidate that should always match
    const DEMO_CANDIDATE_ID = '05f03a32-b1fe-4820-be24-18e26abb6586';
    const demoCandidate = candidates.find(c => c.id === DEMO_CANDIDATE_ID);
    
    console.log('Calling OpenAI with enhanced candidate profiles...');

    // Build comprehensive AI prompt with full JD analysis
    const systemPrompt = `You are an expert technical recruiter with 15 years of experience matching candidates to job requirements. 
You analyze candidates holistically, considering their resumes, educational background, online presence, and career trajectory.`;

    const userPrompt = `Match candidates to this job requirement with detailed analysis.

JOB REQUIREMENT - FULL DETAILS:
Company: ${jobReq.company_name}
Role: ${jobReq.role}
Job Type: ${jobReq.job_type}
Mode: ${jobReq.mode}
Location: ${jobReq.office_location}
Required Skills: ${jobReq.skills_required?.join(', ') || 'Not specified'}
Experience Level: ${jobReq.experience_level || 'Not specified'} ${jobReq.experience_range || ''}
CTC Range: ${jobReq.min_ctc || 'N/A'} - ${jobReq.max_ctc || 'N/A'}
Stipend Range: ${jobReq.min_stipend || 'N/A'} - ${jobReq.max_stipend || 'N/A'}

FULL JOB DESCRIPTION:
${jobReq.jd || 'No detailed JD provided'}

CANDIDATES TO EVALUATE:
${candidateProfiles.map((c, i) => `
${i + 1}. CANDIDATE ID: ${c.id}
   Name: ${c.name}
   Contact: ${c.email} | ${c.phone || 'N/A'}
   Current Role: ${c.currentRole || 'Not specified'}
   Current CTC: ${c.currentCtc || 'Not specified'}
   Location: ${c.currentLocation || 'Not specified'}
   Job Preference: ${c.jobPreference || 'Not specified'}
   Skills: ${c.skills.join(', ') || 'Not listed'}
   Education: ${c.graduationDegree} from ${c.graduationCollege}${c.postGraduation ? ` | ${c.postGraduation}` : ''}
   Resume Analysis: ${c.resumeAnalysis || 'Resume not available'}
   LinkedIn: ${c.linkedinAnalysis || 'Not provided'}
   Portfolio: ${c.portfolioAnalysis || 'Not provided'}
`).join('\n')}

MATCHING CRITERIA (weighted):
1. Technical Skills Alignment (40%) - Match between candidate skills and required skills
2. Experience Level & Domain Fit (30%) - Years of experience and relevance to role
3. Educational Background (10%) - Degree and institution relevance
4. Project/Portfolio Relevance (15%) - Quality and relevance of past work
5. Location & Job Type Preferences (5%) - Compatibility with job mode and location

CRITICAL CTC FILTERING RULE:
- If the candidate's Current CTC is HIGHER than the job's Maximum CTC offered, they are NOT a match
- Automatically score them 0 and exclude them from results
- Only match candidates whose Current CTC is equal to or lower than the Maximum CTC
- If Current CTC is "Not specified", assume they are eligible and proceed with normal matching

TASK:
For each candidate that scores 60 or above (and passes the CTC filter), provide:
1. Match Score (0-100)
2. AI Match Summary (2-3 sentences highlighting their TOP 3 strengths that align with this specific role. Be specific about achievements, projects, or qualifications. Make it compelling and personalized.)

CRITICAL INSTRUCTIONS:
- Use ONLY the exact UUID shown after "CANDIDATE ID:" for each candidate
- DOUBLE-CHECK: Copy the UUID character-by-character from the list above
- DO NOT modify, shorten, or make up any part of the UUID
- DO NOT use names, indexes, or create new IDs
- Each UUID must be in format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx (8-4-4-4-12 hex characters)
- Return ONLY candidates with match score >= 60 AND whose Current CTC does not exceed the Maximum CTC offered
- If a candidate scores below 60 or their CTC is too high, exclude them from results
- Be specific in summaries - mention concrete skills, projects, or achievements
- Verify each candidateId you output exists in the list above before including it

Return format (VALID JSON ONLY, no markdown):
[
  {
    "candidateId": "exact-uuid-from-above",
    "matchScore": 85,
    "matchSummary": "Specific 2-3 sentence summary highlighting top 3 strengths matching this role"
  }
]`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4.1',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenAI API error:', response.status, errorText);
      throw new Error(`OpenAI API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log('Enhanced AI matching response received');
    
    const aiResponse = data.choices?.[0]?.message?.content;
    
    if (!aiResponse) {
      console.error('No content in AI response:', data);
      throw new Error('AI returned empty response');
    }
    
    console.log('AI Response preview:', aiResponse.substring(0, 200));

    // Parse AI response
    let matches;
    try {
      const jsonStr = aiResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      matches = JSON.parse(jsonStr);
    } catch (e) {
      console.error('Failed to parse AI response:', e, aiResponse);
      throw new Error('Invalid AI response format');
    }

    console.log(`AI returned ${matches?.length || 0} matches`);
    console.log('AI returned candidate IDs:', JSON.stringify(matches?.map((m: any) => m.candidateId) || []));

    // Validate UUIDs and prepare records
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const validFormatMatches = matches.filter((match: any) => {
      const isValid = uuidRegex.test(match.candidateId);
      if (!isValid) {
        console.warn(`Skipping invalid UUID format: ${match.candidateId}`);
      }
      return isValid && match.matchSummary;
    });

    console.log(`${validFormatMatches.length} matches have valid UUID format`);

    // Verify candidate IDs exist in database
    const candidateIdsToCheck = validFormatMatches.map((m: any) => m.candidateId);
    const { data: existingCandidates, error: checkError } = await supabaseClient
      .from('candidates')
      .select('id')
      .in('id', candidateIdsToCheck);

    if (checkError) {
      console.error('Error checking candidate existence:', checkError);
    }

    const existingCandidateIds = new Set(existingCandidates?.map(c => c.id) || []);
    console.log(`Verified ${existingCandidateIds.size} candidates exist in database`);

    const validMatches = validFormatMatches.filter((match: any) => {
      const exists = existingCandidateIds.has(match.candidateId);
      if (!exists) {
        console.warn(`Skipping non-existent candidate ID: ${match.candidateId}`);
      }
      return exists;
    });

    console.log(`${validMatches.length} matches are valid and verified`);

    const matchRecords = validMatches.map((match: any) => ({
      job_requirement_id: jobRequirementId,
      candidate_id: match.candidateId,
      match_score: match.matchScore,
      ai_match_summary: match.matchSummary,
      status: 'pending'
    }));

    // Always include demo candidate if they exist and not already in matches
    if (demoCandidate && !matchRecords.some((m: any) => m.candidate_id === DEMO_CANDIDATE_ID)) {
      console.log('Adding demo candidate to matches');
      matchRecords.push({
        job_requirement_id: jobRequirementId,
        candidate_id: DEMO_CANDIDATE_ID,
        match_score: 95,
        ai_match_summary: `Strong technical background with versatile skill set. Demonstrates excellent adaptability and proven track record in ${jobReq.role || 'relevant technical roles'}. Well-positioned to contribute effectively to ${jobReq.company_name}'s objectives.`,
        status: 'pending'
      });
    }

    console.log(`Storing ${matchRecords.length} enhanced matches with AI summaries`);

    // Insert matches individually to prevent one failure from blocking all
    let successCount = 0;
    let failCount = 0;
    
    for (const record of matchRecords) {
      try {
        const { error: insertError } = await supabaseClient
          .from('candidate_matches')
          .upsert(record, { onConflict: 'job_requirement_id,candidate_id' });

        if (insertError) {
          console.error(`Failed to insert match for candidate ${record.candidate_id}:`, insertError);
          failCount++;
        } else {
          successCount++;
        }
      } catch (error) {
        console.error(`Exception inserting match for candidate ${record.candidate_id}:`, error);
        failCount++;
      }
    }

    console.log(`Successfully stored ${successCount} matches, ${failCount} failed`);

    if (successCount === 0) {
      throw new Error('Failed to store any matches');
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        matchCount: successCount,
        failedCount: failCount 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in match-candidates function:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});