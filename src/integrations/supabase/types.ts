export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      admin_candidate_actions: {
        Row: {
          action: string
          admin_user_id: string
          candidate_id: string
          created_at: string | null
          id: string
          notes: string | null
          updated_at: string | null
        }
        Insert: {
          action: string
          admin_user_id: string
          candidate_id: string
          created_at?: string | null
          id?: string
          notes?: string | null
          updated_at?: string | null
        }
        Update: {
          action?: string
          admin_user_id?: string
          candidate_id?: string
          created_at?: string | null
          id?: string
          notes?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_candidate_actions_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: true
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
        ]
      }
      candidate_matches: {
        Row: {
          ai_match_summary: string | null
          candidate_id: string
          created_at: string | null
          feedback: string | null
          id: string
          job_requirement_id: string
          match_score: number | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          ai_match_summary?: string | null
          candidate_id: string
          created_at?: string | null
          feedback?: string | null
          id?: string
          job_requirement_id: string
          match_score?: number | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          ai_match_summary?: string | null
          candidate_id?: string
          created_at?: string | null
          feedback?: string | null
          id?: string
          job_requirement_id?: string
          match_score?: number | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "candidate_matches_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidate_matches_job_requirement_id_fkey"
            columns: ["job_requirement_id"]
            isOneToOne: false
            referencedRelation: "job_requirements"
            referencedColumns: ["id"]
          },
        ]
      }
      candidates: {
        Row: {
          created_at: string | null
          current_city: string | null
          current_ctc: string | null
          current_experience: string | null
          current_latitude: number | null
          current_location: string | null
          current_longitude: number | null
          current_role_title: string | null
          current_state: string | null
          email: string
          experience_type: string | null
          graduation_college: string
          graduation_degree: string
          graduation_percentage_cgpa: number
          id: string
          job_type_preference: string | null
          linkedin_url: string | null
          name: string
          notice_period: number | null
          open_to_work: boolean
          phone: string | null
          portfolio_url: string | null
          post_graduation_college: string | null
          post_graduation_degree: string | null
          post_graduation_percentage_cgpa: number | null
          preferred_locations: string[] | null
          preferred_roles: string[] | null
          resume_url: string | null
          skills: string[] | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          current_city?: string | null
          current_ctc?: string | null
          current_experience?: string | null
          current_latitude?: number | null
          current_location?: string | null
          current_longitude?: number | null
          current_role_title?: string | null
          current_state?: string | null
          email: string
          experience_type?: string | null
          graduation_college: string
          graduation_degree: string
          graduation_percentage_cgpa: number
          id?: string
          job_type_preference?: string | null
          linkedin_url?: string | null
          name: string
          notice_period?: number | null
          open_to_work?: boolean
          phone?: string | null
          portfolio_url?: string | null
          post_graduation_college?: string | null
          post_graduation_degree?: string | null
          post_graduation_percentage_cgpa?: number | null
          preferred_locations?: string[] | null
          preferred_roles?: string[] | null
          resume_url?: string | null
          skills?: string[] | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          current_city?: string | null
          current_ctc?: string | null
          current_experience?: string | null
          current_latitude?: number | null
          current_location?: string | null
          current_longitude?: number | null
          current_role_title?: string | null
          current_state?: string | null
          email?: string
          experience_type?: string | null
          graduation_college?: string
          graduation_degree?: string
          graduation_percentage_cgpa?: number
          id?: string
          job_type_preference?: string | null
          linkedin_url?: string | null
          name?: string
          notice_period?: number | null
          open_to_work?: boolean
          phone?: string | null
          portfolio_url?: string | null
          post_graduation_college?: string | null
          post_graduation_degree?: string | null
          post_graduation_percentage_cgpa?: number | null
          preferred_locations?: string[] | null
          preferred_roles?: string[] | null
          resume_url?: string | null
          skills?: string[] | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "candidates_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      job_requirements: {
        Row: {
          company_name: string
          created_at: string | null
          experience_level: string | null
          experience_range: string | null
          id: string
          jd: string | null
          job_type: string
          max_ctc: string | null
          max_stipend: string | null
          min_ctc: string | null
          min_stipend: string | null
          mode: string
          office_location: string | null
          poc_email: string
          poc_mobile: string
          poc_name: string
          role: string
          skills_required: string[] | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          company_name: string
          created_at?: string | null
          experience_level?: string | null
          experience_range?: string | null
          id?: string
          jd?: string | null
          job_type: string
          max_ctc?: string | null
          max_stipend?: string | null
          min_ctc?: string | null
          min_stipend?: string | null
          mode: string
          office_location?: string | null
          poc_email: string
          poc_mobile: string
          poc_name: string
          role: string
          skills_required?: string[] | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          company_name?: string
          created_at?: string | null
          experience_level?: string | null
          experience_range?: string | null
          id?: string
          jd?: string | null
          job_type?: string
          max_ctc?: string | null
          max_stipend?: string | null
          min_ctc?: string | null
          min_stipend?: string | null
          mode?: string
          office_location?: string | null
          poc_email?: string
          poc_mobile?: string
          poc_name?: string
          role?: string
          skills_required?: string[] | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "job_requirements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      temporary_links: {
        Row: {
          company_name: string | null
          created_at: string
          expiry_date: string
          generated_by: string
          id: string
          job_requirement_id: string
          link_token: string
          num_profiles_shared: number | null
          recruiter_email: string | null
          role_title: string | null
        }
        Insert: {
          company_name?: string | null
          created_at?: string
          expiry_date: string
          generated_by: string
          id?: string
          job_requirement_id: string
          link_token: string
          num_profiles_shared?: number | null
          recruiter_email?: string | null
          role_title?: string | null
        }
        Update: {
          company_name?: string | null
          created_at?: string
          expiry_date?: string
          generated_by?: string
          id?: string
          job_requirement_id?: string
          link_token?: string
          num_profiles_shared?: number | null
          recruiter_email?: string | null
          role_title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "temporary_links_job_requirement_id_fkey"
            columns: ["job_requirement_id"]
            isOneToOne: false
            referencedRelation: "job_requirements"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_recruiter: {
        Args: { _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      user_role: "student" | "recruiter" | "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      user_role: ["student", "recruiter", "admin"],
    },
  },
} as const
