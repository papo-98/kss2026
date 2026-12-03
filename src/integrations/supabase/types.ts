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
      annual_deposits: {
        Row: {
          amount: number
          id: string
          member_id: string
          method: string | null
          paid_date: string | null
          status: string | null
          year: number
        }
        ComputedFields: never
        Insert: {
          amount?: number
          id?: string
          member_id: string
          method?: string | null
          paid_date?: string | null
          status?: string | null
          year: number
        }
        Update: {
          amount?: number
          id?: string
          member_id?: string
          method?: string | null
          paid_date?: string | null
          status?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "annual_deposits_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      loan_history: {
        Row: {
          amount: number
          bunga: number
          date: string
          denda: number
          id: string
          member_id: string
          note: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number
          bunga?: number
          date: string
          denda?: number
          id?: string
          member_id: string
          note?: string | null
        }
        Update: {
          amount?: number
          bunga?: number
          date?: string
          denda?: number
          id?: string
          member_id?: string
          note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "loan_history_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      loan_payments: {
        Row: {
          bunga: number
          denda: number
          id: string
          loan_id: string
          member_id: string
          method: string | null
          note: string | null
          pay_date: string | null
          pokok: number
        }
        ComputedFields: never
        Insert: {
          bunga?: number
          denda?: number
          id?: string
          loan_id: string
          member_id: string
          method?: string | null
          note?: string | null
          pay_date?: string | null
          pokok?: number
        }
        Update: {
          bunga?: number
          denda?: number
          id?: string
          loan_id?: string
          member_id?: string
          method?: string | null
          note?: string | null
          pay_date?: string | null
          pokok?: number
        }
        Relationships: [
          {
            foreignKeyName: "loan_payments_loan_id_fkey"
            columns: ["loan_id"]
            isOneToOne: false
            referencedRelation: "loans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loan_payments_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      loans: {
        Row: {
          amount: number
          created_at: string
          end_date: string | null
          id: string
          loan_date: string | null
          member_id: string
          note: string | null
          start_date: string | null
          tenor_months: number
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          end_date?: string | null
          id?: string
          loan_date?: string | null
          member_id: string
          note?: string | null
          start_date?: string | null
          tenor_months?: number
        }
        Update: {
          amount?: number
          created_at?: string
          end_date?: string | null
          id?: string
          loan_date?: string | null
          member_id?: string
          note?: string | null
          start_date?: string | null
          tenor_months?: number
        }
        Relationships: [
          {
            foreignKeyName: "loans_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          code: number
          created_at: string
          id: string
          is_dummy: boolean
          name: string
          rekening: string | null
          user_id: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          code: number
          created_at?: string
          id?: string
          is_dummy?: boolean
          name: string
          rekening?: string | null
          user_id?: string | null
          username?: string | null
        }
        Update: {
          code?: number
          created_at?: string
          id?: string
          is_dummy?: boolean
          name?: string
          rekening?: string | null
          user_id?: string | null
          username?: string | null
        }
        Relationships: []
      }
      savings: {
        Row: {
          deposit: number
          id: string
          member_id: string
          method: string | null
          month: number
          note: string | null
          paid_date: string | null
          tabungan: number
          wajib: number
          year: number
        }
        ComputedFields: never
        Insert: {
          deposit?: number
          id?: string
          member_id: string
          method?: string | null
          month: number
          note?: string | null
          paid_date?: string | null
          tabungan?: number
          wajib?: number
          year: number
        }
        Update: {
          deposit?: number
          id?: string
          member_id?: string
          method?: string | null
          month?: number
          note?: string | null
          paid_date?: string | null
          tabungan?: number
          wajib?: number
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "savings_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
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
      admin_exists: { Args: Record<PropertyKey, never>; Returns: boolean }
      cooperative_balance: {
        Args: Record<PropertyKey, never>
        Returns: {
          member_count: number
          outstanding_loans: number
          total_funds: number
          total_interest: number
        }[]
      }
      cooperative_interest_by_year: {
        Args: Record<PropertyKey, never>
        Returns: {
          total_interest: number
          year: number
        }[]
      }
      cooperative_kas: { Args: Record<PropertyKey, never>; Returns: number }
      cooperative_savings_leaderboard: {
        Args: Record<PropertyKey, never>
        Returns: {
          is_me: boolean
          name: string
          total_savings: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_member_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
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
