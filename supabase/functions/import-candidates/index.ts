import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CandidateRow {
  name: string;
  email: string;
  phone?: string;
  resume_url?: string;
  linkedin_url?: string;
  portfolio_url?: string;
  current_location?: string;
  skills?: string[];
  job_type_preference?: string;
  preferred_roles?: string[];
  preferred_locations?: string[];
  current_role_title?: string;
  notice_period?: number;
  experience_type?: string;
  current_experience?: string;
  graduation_degree: string;
  graduation_college: string;
  graduation_percentage_cgpa: number;
  post_graduation_degree?: string;
  post_graduation_college?: string;
  post_graduation_percentage_cgpa?: number;
  current_city?: string;
  current_state?: string;
  current_latitude?: number;
  current_longitude?: number;
  open_to_work?: boolean;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function parseArrayField(value: string): string[] | null {
  if (!value || value === '') return null;
  try {
    // Handle array format like ["item1", "item2"]
    const parsed = JSON.parse(value.replace(/'/g, '"'));
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { csvData } = await req.json();
    
    if (!csvData) {
      throw new Error('No CSV data provided');
    }

    const lines = csvData.split('\n').filter((line: string) => line.trim());
    const headers = parseCSVLine(lines[0]);
    
    console.log('Headers:', headers);
    console.log('Total lines:', lines.length);

    const candidates: CandidateRow[] = [];
    
    for (let i = 1; i < lines.length; i++) {
      const values = parseCSVLine(lines[i]);
      
      if (values.length < 2 || !values[1]) continue; // Skip if no name
      
      const candidate: any = {};
      
      headers.forEach((header, index) => {
        const value = values[index];
        
        if (!value || value === '') return;
        
        switch (header) {
          case 'name':
          case 'email':
          case 'phone':
          case 'resume_url':
          case 'linkedin_url':
          case 'portfolio_url':
          case 'current_location':
          case 'current_role_title':
          case 'experience_type':
          case 'current_experience':
          case 'graduation_degree':
          case 'graduation_college':
          case 'post_graduation_degree':
          case 'post_graduation_college':
          case 'current_city':
          case 'current_state':
            candidate[header] = value;
            break;
          case 'job_type_preference':
            // Handle multiple values - take the first one
            const jobTypes = value.split(',').map(v => v.trim());
            candidate[header] = jobTypes[0];
            break;
          case 'skills':
          case 'preferred_roles':
          case 'preferred_locations':
            candidate[header] = parseArrayField(value);
            break;
          case 'notice_period':
          case 'current_latitude':
          case 'current_longitude':
            const num = parseFloat(value);
            if (!isNaN(num)) candidate[header] = num;
            break;
          case 'graduation_percentage_cgpa':
          case 'post_graduation_percentage_cgpa':
            const cgpa = parseFloat(value);
            if (!isNaN(cgpa)) candidate[header] = cgpa;
            break;
          case 'open_to_work':
            candidate[header] = value.toUpperCase() === 'TRUE';
            break;
        }
      });
      
      // Required fields
      if (candidate.name && candidate.email && candidate.graduation_degree && 
          candidate.graduation_college && candidate.graduation_percentage_cgpa) {
        candidates.push(candidate);
      }
    }

    console.log('Parsed candidates:', candidates.length);

    // Insert candidates in batches
    const batchSize = 100;
    let inserted = 0;
    const errors = [];

    for (let i = 0; i < candidates.length; i += batchSize) {
      const batch = candidates.slice(i, i + batchSize);
      
      const { data, error } = await supabase
        .from('candidates')
        .insert(batch)
        .select();

      if (error) {
        console.error('Batch insert error:', error);
        errors.push({ batch: i / batchSize, error: error.message });
      } else {
        inserted += data?.length || 0;
        console.log(`Inserted batch ${i / batchSize + 1}: ${data?.length} records`);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Imported ${inserted} candidates`,
        total: candidates.length,
        errors: errors.length > 0 ? errors : undefined,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error importing candidates:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
