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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      content_reviews: {
        Row: {
          id: string
          content_type: string
          content_id: string
          review_status: string
          reviewer_name: string
          reviewer_license: string
          source_citation: string
          review_notes: string | null
          reviewed_at: string
          next_review_date: string | null
          reviewed_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          content_type: string
          content_id: string
          review_status: string
          reviewer_name: string
          reviewer_license: string
          source_citation: string
          review_notes?: string | null
          reviewed_at?: string
          next_review_date?: string | null
          reviewed_by?: string | null
          created_at?: string
        }
        Update: never
        Relationships: []
      }
      impact_events: {
        Row: {
          id: number
          event_type: string
          topic: string | null
          region: string | null
          language: string
          created_date: string
        }
        Insert: {
          event_type: string
          topic?: string | null
          region?: string | null
          language: string
          created_date?: string
        }
        Update: never
        Relationships: []
      }
      facilities: {
        Row: {
          address: string
          created_at: string
          district: string
          hours: string
          id: string
          is_example: boolean
          name: string
          phone: string
          region: string
          services: string[]
          verified: boolean
          verified_at: string | null
          verified_by: string | null
          verification_source: string | null
        }
        Insert: {
          address?: string
          created_at?: string
          district: string
          hours?: string
          id?: string
          is_example?: boolean
          name: string
          phone?: string
          region: string
          services?: string[]
          verified?: boolean
          verified_at?: string | null
          verified_by?: string | null
          verification_source?: string | null
        }
        Update: {
          address?: string
          created_at?: string
          district?: string
          hours?: string
          id?: string
          is_example?: boolean
          name?: string
          phone?: string
          region?: string
          services?: string[]
          verified?: boolean
          verified_at?: string | null
          verified_by?: string | null
          verification_source?: string | null
        }
        Relationships: []
      }
      child_nutrition_profiles: {
        Row: {
          age_months: number
          allergies: string[]
          breastfeeding_status: string
          budget_tier: string
          child_record_id: string | null
          has_fridge: boolean
          id: string
          pantry_items: string[]
          region: string
          updated_at: string
          user_id: string
        }
        Insert: {
          age_months: number
          allergies?: string[]
          breastfeeding_status: string
          budget_tier: string
          child_record_id?: string | null
          has_fridge?: boolean
          id?: string
          pantry_items?: string[]
          region: string
          updated_at?: string
          user_id: string
        }
        Update: {
          age_months?: number
          allergies?: string[]
          breastfeeding_status?: string
          budget_tier?: string
          child_record_id?: string | null
          has_fridge?: boolean
          id?: string
          pantry_items?: string[]
          region?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      health_records: {
        Row: {
          created_at: string
          details: Json
          id: string
          kind: string
          record_date: string
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          details?: Json
          id?: string
          kind: string
          record_date: string
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          details?: Json
          id?: string
          kind?: string
          record_date?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "health_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          birth_date: string | null
          created_at: string
          display_name: string
          id: string
          language: string
          terms_accepted_at: string | null
        }
        Insert: {
          birth_date?: string | null
          created_at?: string
          display_name?: string
          id: string
          language?: string
          terms_accepted_at?: string | null
        }
        Update: {
          birth_date?: string | null
          created_at?: string
          display_name?: string
          id?: string
          language?: string
          terms_accepted_at?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          role: string
          user_id: string
        }
        Insert: {
          role?: string
          user_id: string
        }
        Update: {
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      weekly_timetables: {
        Row: {
          age_band: string
          created_at: string
          diversity_score: number
          id: string
          language: string
          plan_json: Json
          prep_ahead_json: Json
          profile_id: string
          shopping_list_json: Json
          user_id: string
          week_start: string
        }
        Insert: {
          age_band: string
          created_at?: string
          diversity_score?: number
          id?: string
          language: string
          plan_json: Json
          prep_ahead_json?: Json
          profile_id: string
          shopping_list_json?: Json
          user_id: string
          week_start: string
        }
        Update: {
          age_band?: string
          created_at?: string
          diversity_score?: number
          id?: string
          language?: string
          plan_json?: Json
          prep_ahead_json?: Json
          profile_id?: string
          shopping_list_json?: Json
          user_id?: string
          week_start?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      impact_summary: {
        Args: { from_date: string; to_date: string }
        Returns: { created_date: string; event_type: string; topic: string | null; region: string | null; language: string; events: number }[]
      }
      published_content_reviews: {
        Args: never
        Returns: { content_type: string; content_id: string; review_status: string; reviewer_name: string; reviewer_license: string; source_citation: string; reviewed_at: string; next_review_date: string | null }[]
      }
      has_role: { Args: { _role: string; _user_id: string }; Returns: boolean }
      registered_adult: { Args: never; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
