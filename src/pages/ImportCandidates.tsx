import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Upload, Loader2 } from "lucide-react";
import Layout from "@/components/Layout";

const ImportCandidates = () => {
  const [importing, setImporting] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const { toast } = useToast();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleImport = async () => {
    if (!file) {
      toast({
        title: "No file selected",
        description: "Please select a CSV file to import",
        variant: "destructive",
      });
      return;
    }

    setImporting(true);

    try {
      const csvData = await file.text();

      const { data, error } = await supabase.functions.invoke('import-candidates', {
        body: { csvData },
      });

      if (error) throw error;

      toast({
        title: "Import successful",
        description: data.message || `Imported ${data.total} candidates`,
      });

      setFile(null);
      const fileInput = document.getElementById('csv-file') as HTMLInputElement;
      if (fileInput) fileInput.value = '';

    } catch (error: any) {
      console.error('Import error:', error);
      toast({
        title: "Import failed",
        description: error.message || "Failed to import candidates",
        variant: "destructive",
      });
    } finally {
      setImporting(false);
    }
  };

  return (
    <Layout>
      <div className="container mx-auto py-8 px-4">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>Import Candidates</CardTitle>
            <CardDescription>
              Upload a CSV file to bulk import candidate data
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="csv-file" className="block text-sm font-medium">
                Select CSV File
              </label>
              <input
                id="csv-file"
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
              />
              {file && (
                <p className="text-sm text-muted-foreground">
                  Selected: {file.name}
                </p>
              )}
            </div>

            <Button
              onClick={handleImport}
              disabled={!file || importing}
              className="w-full"
            >
              {importing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Importing...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Import Candidates
                </>
              )}
            </Button>

            <div className="mt-4 p-4 bg-muted rounded-md">
              <h3 className="text-sm font-semibold mb-2">CSV Format Requirements:</h3>
              <ul className="text-xs space-y-1 text-muted-foreground">
                <li>• First row must contain column headers</li>
                <li>• Required fields: name, email, graduation_degree, graduation_college, graduation_percentage_cgpa</li>
                <li>• Array fields (skills, preferred_roles, preferred_locations) should use JSON format: ["item1", "item2"]</li>
                <li>• Boolean fields (open_to_work) should use TRUE/FALSE</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default ImportCandidates;
