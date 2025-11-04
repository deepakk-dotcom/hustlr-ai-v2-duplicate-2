import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { role } = await req.json();
    
    console.log('Demo login request for role:', role);
    
    // Map roles to user IDs
    const userIdMap: Record<string, string> = {
      student: '468ecbcf-cbd9-436b-b86e-f8824e499d1b',
      recruiter: '1e702cc5-2679-44a2-bdac-649a49d81a99',
      admin: '5d144c86-a77c-4d31-bc39-0b345e6efdcb'
    };

    const userId = userIdMap[role];
    
    if (!userId) {
      console.error('Invalid role specified:', role);
      return new Response(
        JSON.stringify({ error: 'Invalid role specified' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const demoPassword = 'demo12345';

    // Create admin client with service role key
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    console.log('Resetting password for user:', userId);

    // Reset the user's password to the demo password
    const { data: updateData, error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
      userId,
      { password: demoPassword }
    );

    if (updateError) {
      console.error('Error updating password:', updateError);
      throw updateError;
    }

    console.log('Password reset successful, getting user email...');

    // Get the user's email
    const { data: userData, error: userError } = await supabaseAdmin.auth.admin.getUserById(userId);
    
    if (userError || !userData.user?.email) {
      console.error('Error getting user:', userError);
      throw userError || new Error('User email not found');
    }

    console.log('User email retrieved, signing in...');

    // Create a regular client to sign in
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    // Sign in with the password
    const { data: signInData, error: signInError } = await supabaseClient.auth.signInWithPassword({
      email: userData.user.email,
      password: demoPassword,
    });

    if (signInError) {
      console.error('Error signing in:', signInError);
      throw signInError;
    }

    if (!signInData.session) {
      throw new Error('No session returned from sign in');
    }

    console.log('Sign in successful, returning session');

    return new Response(
      JSON.stringify({ session: signInData.session }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error in demo-login function:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
