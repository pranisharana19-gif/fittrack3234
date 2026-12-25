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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      body_measurements: {
        Row: {
          chest_cm: number | null
          chest_cm_precise: number | null
          created_at: string
          hips_cm: number | null
          hips_cm_precise: number | null
          id: string
          measured_on: string
          user_id: string
          waist_cm: number | null
          waist_cm_precise: number | null
          weight_kg: number | null
          weight_kg_precise: number | null
        }
        ComputedFields: never
        Insert: {
          chest_cm?: number | null
          chest_cm_precise?: number | null
          created_at?: string
          hips_cm?: number | null
          hips_cm_precise?: number | null
          id?: string
          measured_on: string
          user_id?: string
          waist_cm?: number | null
          waist_cm_precise?: number | null
          weight_kg?: number | null
          weight_kg_precise?: number | null
        }
        Update: {
          chest_cm?: number | null
          chest_cm_precise?: number | null
          created_at?: string
          hips_cm?: number | null
          hips_cm_precise?: number | null
          id?: string
          measured_on?: string
          user_id?: string
          waist_cm?: number | null
          waist_cm_precise?: number | null
          weight_kg?: number | null
          weight_kg_precise?: number | null
        }
        Relationships: []
      }
      favourite_exercises: {
        Row: {
          created_at: string
          exercise: NonNullable<Json>
          exercise_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exercise: NonNullable<Json>
          exercise_id: number
          user_id: string
        }
        Update: {
          created_at?: string
          exercise?: NonNullable<Json>
          exercise_id?: number
          user_id?: string
        }
        Relationships: []
      }
      fitness_goals: {
        Row: {
          updated_at: string
          user_id: string
          weekly_workouts: number
        }
        ComputedFields: never
        Insert: {
          updated_at?: string
          user_id?: string
          weekly_workouts: number
        }
        Update: {
          updated_at?: string
          user_id?: string
          weekly_workouts?: number
        }
        Relationships: []
      }
      planned_workouts: {
        Row: {
          created_at: string
          routine_id: string
          user_id: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          routine_id: string
          user_id?: string
          weekday: number
        }
        Update: {
          created_at?: string
          routine_id?: string
          user_id?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "planned_workouts_routine_id_fkey"
            columns: ["routine_id"]
            isOneToOne: false
            referencedRelation: "workout_routines"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          theme_mode: string
          unit_system: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          theme_mode?: string
          unit_system?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          theme_mode?: string
          unit_system?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      workout_routines: {
        Row: {
          created_at: string
          exercises: NonNullable<Json>
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exercises?: NonNullable<Json>
          id?: string
          name: string
          user_id: string
        }
        Update: {
          created_at?: string
          exercises?: NonNullable<Json>
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      workout_sessions: {
        Row: {
          completed_at: string
          exercises: NonNullable<Json>
          id: string
          notes: string
          routine_id: string | null
          routine_name: string
          total_sets: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          exercises: NonNullable<Json>
          id?: string
          notes?: string
          routine_id?: string | null
          routine_name: string
          total_sets: number
          user_id?: string
        }
        Update: {
          completed_at?: string
          exercises?: NonNullable<Json>
          id?: string
          notes?: string
          routine_id?: string | null
          routine_name?: string
          total_sets?: number
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      exercise_lifts: {
        Row: {
          completed_at: string | null
          exercise_name: string | null
          muscle_group: string | null
          reps: number | null
          session_id: string | null
          top_kg: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      personal_bests: {
        Row: {
          achieved_at: string | null
          best_kg: number | null
          best_reps: number | null
          exercise_name: string | null
          last_at: string | null
          last_kg: number | null
          muscle_group: string | null
          sessions: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      weekly_workout_summary: {
        Args: { tz: string; week_count?: number }
        Returns: {
          sets: number
          week_start: string
          workouts: number
        }[]
      }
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
