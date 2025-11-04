import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { UserCircle, Briefcase, Shield, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
const Login = () => {
  const navigate = useNavigate();
  const {
    toast
  } = useToast();
  const [loadingDemo, setLoadingDemo] = useState<string | null>(null);
  const handleDemoLogin = async (role: 'admin' | 'recruiter' | 'student') => {
    setLoadingDemo(role);
    const redirectMap = {
      admin: '/admin-dashboard',
      recruiter: '/recruiter-portal',
      student: '/student-profile'
    };
    try {
      console.log('Calling demo-login function for role:', role);

      // Call the demo-login edge function
      const {
        data,
        error
      } = await supabase.functions.invoke('demo-login', {
        body: {
          role
        }
      });
      console.log('Edge function response:', {
        data,
        error
      });
      if (error) {
        console.error('Edge function error:', error);
        throw error;
      }
      if (!data) {
        throw new Error('No data returned from edge function');
      }
      if (!data.session) {
        console.error('Session missing from response:', data);
        throw new Error('Auth Session Missing - no session in response');
      }
      const session = data.session;
      console.log('Session data received:', {
        hasAccessToken: !!session.access_token,
        hasRefreshToken: !!session.refresh_token,
        hasUser: !!session.user
      });
      if (!session.access_token || !session.refresh_token) {
        console.error('Invalid session data:', session);
        throw new Error('Auth Session Missing - invalid tokens');
      }

      // Set the session from the edge function response
      const {
        error: sessionError
      } = await supabase.auth.setSession({
        access_token: session.access_token,
        refresh_token: session.refresh_token
      });
      if (sessionError) {
        console.error('setSession error:', sessionError);
        throw sessionError;
      }
      console.log('Session set successfully, navigating to:', redirectMap[role]);
      toast({
        title: "Demo Login Successful",
        description: `Welcome to the ${role} portal demo!`
      });
      navigate(redirectMap[role]);
    } catch (error: any) {
      console.error('Demo login error:', error);
      toast({
        title: "Demo Login Failed",
        description: error.message || "Please try again or contact support.",
        variant: "destructive"
      });
    } finally {
      setLoadingDemo(null);
    }
  };
  return <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-sidebar/10 p-4">
      <div className="w-full max-w-6xl">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold mb-4">
            <span className="text-primary">H</span>ustlr
          </h1>
          <p className="text-xl text-muted-foreground">
            AI-Powered Talent Matching Platform
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Student Login Card */}
          <Card className="hover:shadow-xl transition-all duration-300 border-2 hover:border-primary/50">
            <CardHeader className="text-center pb-4">
              <div className="mx-auto mb-4 w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                <UserCircle className="w-12 h-12 text-primary" />
              </div>
              <CardTitle className="text-2xl">Student Portal</CardTitle>
              <CardDescription className="text-base">
                Find your dream job with AI-powered matching
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>✓ Build your profile</p>
                <p>✓ Get matched with top companies</p>
                <p>✓ Track your applications</p>
              </div>
              <Link to="/auth/student" className="block">
                <Button className="w-full" size="lg">
                  Login as Student
                </Button>
              </Link>
              <Button className="w-full" size="lg" variant="outline" onClick={() => handleDemoLogin('student')} disabled={loadingDemo !== null}>
                <Zap className="w-4 h-4 mr-2" />
                {loadingDemo === 'student' ? 'Logging in...' : 'Demo Login (Student)'}
              </Button>
            </CardContent>
          </Card>

          {/* Recruiter Login Card */}
          <Card className="hover:shadow-xl transition-all duration-300 border-2 hover:border-primary/50">
            <CardHeader className="text-center pb-4">
              <div className="mx-auto mb-4 w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                <Briefcase className="w-12 h-12 text-primary" />
              </div>
              <CardTitle className="text-2xl">CR Portal</CardTitle>
              <CardDescription className="text-base">
                Find the perfect candidates for your team
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>✓ Post job requirements</p>
                <p>✓ AI-powered candidate matching</p>
                <p>✓ Manage shortlisted candidates</p>
              </div>
              <Link to="/auth/recruiter" className="block">
                <Button className="w-full" size="lg">
                  Login as Recruiter
                </Button>
              </Link>
              <Button className="w-full" size="lg" variant="outline" onClick={() => handleDemoLogin('recruiter')} disabled={loadingDemo !== null}>
                <Zap className="w-4 h-4 mr-2" />
                {loadingDemo === 'recruiter' ? 'Logging in...' : 'Demo Login (Recruiter)'}
              </Button>
            </CardContent>
          </Card>

          {/* Admin Login Card */}
          <Card className="hover:shadow-xl transition-all duration-300 border-2 hover:border-primary/50">
            <CardHeader className="text-center pb-4">
              <div className="mx-auto mb-4 w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                <Shield className="w-12 h-12 text-primary" />
              </div>
              <CardTitle className="text-2xl">SS Portal</CardTitle>
              <CardDescription className="text-base">
                Manage platform and oversee activities
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>✓ Company-wise overview</p>
                <p>✓ Manage candidates</p>
                <p>✓ Student analytics</p>
              </div>
              <Link to="/auth/admin" className="block">
                <Button className="w-full" size="lg">
                  Login as Admin
                </Button>
              </Link>
              <Button className="w-full" size="lg" variant="outline" onClick={() => handleDemoLogin('admin')} disabled={loadingDemo !== null}>
                <Zap className="w-4 h-4 mr-2" />
                {loadingDemo === 'admin' ? 'Logging in...' : 'Demo Login (Admin)'}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="text-center mt-8 space-y-2">
          
          
        </div>
      </div>
    </div>;
};
export default Login;