import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const openAIApiKey = Deno.env.get('OPENAI_API_KEY');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { feedbacks } = await req.json();

    if (!feedbacks || feedbacks.length === 0) {
      return new Response(
        JSON.stringify({ 
          summary: "No feedback available yet. Keep applying to opportunities to receive personalized improvement suggestions!",
          suggestions: []
        }), 
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const prompt = `You are a career counselor analyzing rejection feedback from recruiters. 
Below are the feedbacks from various companies:

${feedbacks.map((f: string, i: number) => `${i + 1}. ${f}`).join('\n')}

Please provide:
1. A brief summary paragraph (2-3 sentences) of common themes in the feedback
2. 3-5 actionable improvement suggestions for the candidate

Format your response as JSON:
{
  "summary": "Brief summary paragraph",
  "suggestions": ["suggestion 1", "suggestion 2", ...]
}`;

    console.log('Calling OpenAI API for feedback analysis');

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'You are a helpful career counselor who provides constructive and actionable feedback.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 800,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenAI API error:', response.status, errorText);
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.choices[0].message.content;
    
    console.log('AI Response:', aiResponse);

    // Parse the JSON response from AI
    let result;
    try {
      result = JSON.parse(aiResponse);
    } catch (e) {
      // If AI didn't return valid JSON, create a structured response
      result = {
        summary: aiResponse,
        suggestions: []
      };
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in analyze-feedback function:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        summary: "Unable to analyze feedback at this time. Please try again later.",
        suggestions: []
      }), 
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
