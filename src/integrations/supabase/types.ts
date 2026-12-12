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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_emails: {
        Row: {
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      cases: {
        Row: {
          background: string
          company: string
          competitors: NonNullable<Json>
          created_at: string
          difficulty: string
          id: string
          industry: string
          is_published: boolean
          key_learnings: NonNullable<Json>
          key_numbers: NonNullable<Json>
          problem: string
          slug: string
          source_links: NonNullable<Json>
          summary: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          background?: string
          company: string
          competitors?: NonNullable<Json>
          created_at?: string
          difficulty?: string
          id?: string
          industry: string
          is_published?: boolean
          key_learnings?: NonNullable<Json>
          key_numbers?: NonNullable<Json>
          problem?: string
          slug: string
          source_links?: NonNullable<Json>
          summary?: string
          title: string
          updated_at?: string
        }
        Update: {
          background?: string
          company?: string
          competitors?: NonNullable<Json>
          created_at?: string
          difficulty?: string
          id?: string
          industry?: string
          is_published?: boolean
          key_learnings?: NonNullable<Json>
          key_numbers?: NonNullable<Json>
          problem?: string
          slug?: string
          source_links?: NonNullable<Json>
          summary?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      companies: {
        Row: {
          acquisitions: NonNullable<Json>
          advantages: NonNullable<Json>
          competitors: NonNullable<Json>
          created_at: string
          customers: string
          founded_year: number | null
          founders: NonNullable<Json>
          funding_history: NonNullable<Json>
          headquarters: string
          id: string
          industry: string
          investors: NonNullable<Json>
          is_published: boolean
          last_researched_on: string | null
          logo_url: string
          milestones: NonNullable<Json>
          name: string
          opportunities: NonNullable<Json>
          positioning: string
          products: NonNullable<Json>
          revenue_info: string
          revenue_model: string
          revenue_source_url: string
          risks: NonNullable<Json>
          slug: string
          sources: NonNullable<Json>
          stage: string | null
          strengths: NonNullable<Json>
          updated_at: string
          weaknesses: NonNullable<Json>
          website: string
          what_it_does: string
        }
        ComputedFields: never
        Insert: {
          acquisitions?: NonNullable<Json>
          advantages?: NonNullable<Json>
          competitors?: NonNullable<Json>
          created_at?: string
          customers?: string
          founded_year?: number | null
          founders?: NonNullable<Json>
          funding_history?: NonNullable<Json>
          headquarters?: string
          id?: string
          industry?: string
          investors?: NonNullable<Json>
          is_published?: boolean
          last_researched_on?: string | null
          logo_url?: string
          milestones?: NonNullable<Json>
          name: string
          opportunities?: NonNullable<Json>
          positioning?: string
          products?: NonNullable<Json>
          revenue_info?: string
          revenue_model?: string
          revenue_source_url?: string
          risks?: NonNullable<Json>
          slug: string
          sources?: NonNullable<Json>
          stage?: string | null
          strengths?: NonNullable<Json>
          updated_at?: string
          weaknesses?: NonNullable<Json>
          website?: string
          what_it_does?: string
        }
        Update: {
          acquisitions?: NonNullable<Json>
          advantages?: NonNullable<Json>
          competitors?: NonNullable<Json>
          created_at?: string
          customers?: string
          founded_year?: number | null
          founders?: NonNullable<Json>
          funding_history?: NonNullable<Json>
          headquarters?: string
          id?: string
          industry?: string
          investors?: NonNullable<Json>
          is_published?: boolean
          last_researched_on?: string | null
          logo_url?: string
          milestones?: NonNullable<Json>
          name?: string
          opportunities?: NonNullable<Json>
          positioning?: string
          products?: NonNullable<Json>
          revenue_info?: string
          revenue_model?: string
          revenue_source_url?: string
          risks?: NonNullable<Json>
          slug?: string
          sources?: NonNullable<Json>
          stage?: string | null
          strengths?: NonNullable<Json>
          updated_at?: string
          weaknesses?: NonNullable<Json>
          website?: string
          what_it_does?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
