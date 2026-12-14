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
      app_config: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      cms_caffeine_presets: {
        Row: {
          caffeine_mg: number
          icon_name: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          caffeine_mg: number
          icon_name?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          caffeine_mg?: number
          icon_name?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      cms_energy_tips: {
        Row: {
          action: string | null
          factor: string
          id: string
          is_active: boolean
          template: string
          updated_at: string
          zone: string
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          factor: string
          id?: string
          is_active?: boolean
          template: string
          updated_at?: string
          zone: string
        }
        Update: {
          action?: string | null
          factor?: string
          id?: string
          is_active?: boolean
          template?: string
          updated_at?: string
          zone?: string
        }
        Relationships: []
      }
      cms_recovery_protocols: {
        Row: {
          category: string
          duration_sec: number
          energy_boost: number
          id: string
          is_active: boolean
          sensor_type: string
          sort_order: number
          steps: NonNullable<Json>
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          duration_sec?: number
          energy_boost: number
          id?: string
          is_active?: boolean
          sensor_type: string
          sort_order?: number
          steps?: NonNullable<Json>
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          duration_sec?: number
          energy_boost?: number
          id?: string
          is_active?: boolean
          sensor_type?: string
          sort_order?: number
          steps?: NonNullable<Json>
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      cms_scenarios: {
        Row: {
          description: string | null
          id: string
          is_active: boolean
          name: string
          payload: NonNullable<Json>
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          payload: NonNullable<Json>
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          payload?: NonNullable<Json>
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      daily_logs: {
        Row: {
          ai_insight: Json | null
          avg_energy: number | null
          caffeine_entries: NonNullable<Json>
          created_at: string
          fatigue_score: number | null
          fatigue_time: number | null
          id: string
          journal_text: string | null
          log_date: string
          mental_state: string
          noise_category: string | null
          noise_time: number | null
          recovery_count: number
          recovery_entries: NonNullable<Json>
          screen_hours: number
          screen_intensity: string
          screen_off_time: number
          sleep_hours: number
          sleep_readiness: number | null
          target_bedtime: number
          updated_at: string
          user_id: string
          wake_hour: number
        }
        ComputedFields: never
        Insert: {
          ai_insight?: Json | null
          avg_energy?: number | null
          caffeine_entries?: NonNullable<Json>
          created_at?: string
          fatigue_score?: number | null
          fatigue_time?: number | null
          id?: string
          journal_text?: string | null
          log_date: string
          mental_state?: string
          noise_category?: string | null
          noise_time?: number | null
          recovery_count?: number
          recovery_entries?: NonNullable<Json>
          screen_hours?: number
          screen_intensity?: string
          screen_off_time: number
          sleep_hours: number
          sleep_readiness?: number | null
          target_bedtime: number
          updated_at?: string
          user_id: string
          wake_hour: number
        }
        Update: {
          ai_insight?: Json | null
          avg_energy?: number | null
          caffeine_entries?: NonNullable<Json>
          created_at?: string
          fatigue_score?: number | null
          fatigue_time?: number | null
          id?: string
          journal_text?: string | null
          log_date?: string
          mental_state?: string
          noise_category?: string | null
          noise_time?: number | null
          recovery_count?: number
          recovery_entries?: NonNullable<Json>
          screen_hours?: number
          screen_intensity?: string
          screen_off_time?: number
          sleep_hours?: number
          sleep_readiness?: number | null
          target_bedtime?: number
          updated_at?: string
          user_id?: string
          wake_hour?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          caffeine_sensitivity: string
          chronotype: string
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          role: string
          target_sleep_hours: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          caffeine_sensitivity?: string
          chronotype?: string
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          role?: string
          target_sleep_hours?: number
          updated_at?: string
        }
        Update: {
          caffeine_sensitivity?: string
          chronotype?: string
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          role?: string
          target_sleep_hours?: number
          updated_at?: string
        }
        Relationships: []
      }
      system_logs: {
        Row: {
          action: string
          actor_id: string | null
          category: string
          created_at: string
          id: string
          ip_hash: string | null
          latency_ms: number | null
          level: string
          metadata: NonNullable<Json>
          status: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          category: string
          created_at?: string
          id?: string
          ip_hash?: string | null
          latency_ms?: number | null
          level?: string
          metadata?: NonNullable<Json>
          status?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          category?: string
          created_at?: string
          id?: string
          ip_hash?: string | null
          latency_ms?: number | null
          level?: string
          metadata?: NonNullable<Json>
          status?: string | null
        }
        Relationships: []
      }
      tasks: {
        Row: {
          created_at: string
          id: string
          is_completed: boolean
          is_deferred: boolean
          log_date: string
          mental_load: string
          scheduled_hour: number | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_completed?: boolean
          is_deferred?: boolean
          log_date: string
          mental_load: string
          scheduled_hour?: number | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_completed?: boolean
          is_deferred?: boolean
          log_date?: string
          mental_load?: string
          scheduled_hour?: number | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_daily_stats: {
        Args: { days?: number }
        Returns: {
          avg_energy: number
          avg_screen: number
          avg_sleep: number
          avg_sleep_readiness: number
          log_date: string
          users: number
        }[]
      }
      app_role: { Args: Record<PropertyKey, never>; Returns: string }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_admin_viewer: { Args: Record<PropertyKey, never>; Returns: boolean }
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
