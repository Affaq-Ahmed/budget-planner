export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      accounts: {
        Row: {
          archived: boolean;
          created_at: string;
          id: string;
          name: string;
          opening_balance_cents: number;
          type: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          archived?: boolean;
          created_at?: string;
          id?: string;
          name: string;
          opening_balance_cents?: number;
          type: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          archived?: boolean;
          created_at?: string;
          id?: string;
          name?: string;
          opening_balance_cents?: number;
          type?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      budgets: {
        Row: {
          amount_cents: number;
          category_id: string;
          created_at: string;
          id: string;
          month: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          amount_cents: number;
          category_id: string;
          created_at?: string;
          id?: string;
          month: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          amount_cents?: number;
          category_id?: string;
          created_at?: string;
          id?: string;
          month?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "budgets_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          archived: boolean;
          color: string;
          created_at: string;
          icon: string;
          id: string;
          name: string;
          type: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          archived?: boolean;
          color?: string;
          created_at?: string;
          icon?: string;
          id?: string;
          name: string;
          type: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          archived?: boolean;
          color?: string;
          created_at?: string;
          icon?: string;
          id?: string;
          name?: string;
          type?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      debt_payments: {
        Row: {
          account_id: string | null;
          amount_cents: number;
          created_at: string;
          debt_id: string;
          id: string;
          note: string | null;
          paid_on: string;
          user_id: string;
        };
        Insert: {
          account_id?: string | null;
          amount_cents: number;
          created_at?: string;
          debt_id: string;
          id?: string;
          note?: string | null;
          paid_on: string;
          user_id: string;
        };
        Update: {
          account_id?: string | null;
          amount_cents?: number;
          created_at?: string;
          debt_id?: string;
          id?: string;
          note?: string | null;
          paid_on?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "debt_payments_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "debt_payments_debt_id_fkey";
            columns: ["debt_id"];
            isOneToOne: false;
            referencedRelation: "debts";
            referencedColumns: ["id"];
          },
        ];
      };
      debts: {
        Row: {
          counterparty: string;
          created_at: string;
          due_date: string | null;
          id: string;
          kind: string;
          note: string | null;
          principal_cents: number;
          settled_at: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          counterparty: string;
          created_at?: string;
          due_date?: string | null;
          id?: string;
          kind: string;
          note?: string | null;
          principal_cents: number;
          settled_at?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          counterparty?: string;
          created_at?: string;
          due_date?: string | null;
          id?: string;
          kind?: string;
          note?: string | null;
          principal_cents?: number;
          settled_at?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      monthly_plans: {
        Row: {
          created_at: string;
          expected_income_cents: number;
          id: string;
          month: string;
          note: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          expected_income_cents?: number;
          id?: string;
          month: string;
          note?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          expected_income_cents?: number;
          id?: string;
          month?: string;
          note?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          currency: string;
          full_name: string | null;
          id: string;
          locale: string;
          onboarded_at: string | null;
          theme: string;
          timezone: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          currency?: string;
          full_name?: string | null;
          id: string;
          locale?: string;
          onboarded_at?: string | null;
          theme?: string;
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          currency?: string;
          full_name?: string | null;
          id?: string;
          locale?: string;
          onboarded_at?: string | null;
          theme?: string;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      savings_goals: {
        Row: {
          archived: boolean;
          category_id: string | null;
          created_at: string;
          id: string;
          name: string;
          target_amount_cents: number;
          target_date: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          archived?: boolean;
          category_id?: string | null;
          created_at?: string;
          id?: string;
          name: string;
          target_amount_cents: number;
          target_date?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          archived?: boolean;
          category_id?: string | null;
          created_at?: string;
          id?: string;
          name?: string;
          target_amount_cents?: number;
          target_date?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "savings_goals_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      transactions: {
        Row: {
          account_id: string | null;
          amount_cents: number;
          category_id: string | null;
          client_id: string | null;
          created_at: string;
          debt_id: string | null;
          id: string;
          note: string | null;
          occurred_on: string;
          payment_method: string | null;
          type: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          account_id?: string | null;
          amount_cents: number;
          category_id?: string | null;
          client_id?: string | null;
          created_at?: string;
          debt_id?: string | null;
          id?: string;
          note?: string | null;
          occurred_on: string;
          payment_method?: string | null;
          type: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          account_id?: string | null;
          amount_cents?: number;
          category_id?: string | null;
          client_id?: string | null;
          created_at?: string;
          debt_id?: string | null;
          id?: string;
          note?: string | null;
          occurred_on?: string;
          payment_method?: string | null;
          type?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_debt_id_fkey";
            columns: ["debt_id"];
            isOneToOne: false;
            referencedRelation: "debts";
            referencedColumns: ["id"];
          },
        ];
      };
      transfers: {
        Row: {
          amount_cents: number;
          client_id: string | null;
          created_at: string;
          from_account_id: string | null;
          id: string;
          note: string | null;
          occurred_on: string;
          to_account_id: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          amount_cents: number;
          client_id?: string | null;
          created_at?: string;
          from_account_id?: string | null;
          id?: string;
          note?: string | null;
          occurred_on: string;
          to_account_id?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          amount_cents?: number;
          client_id?: string | null;
          created_at?: string;
          from_account_id?: string | null;
          id?: string;
          note?: string | null;
          occurred_on?: string;
          to_account_id?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "transfers_from_account_id_fkey";
            columns: ["from_account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transfers_to_account_id_fkey";
            columns: ["to_account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      complete_onboarding: {
        Args: {
          p_account: Json;
          p_categories: Json;
          p_currency: string;
          p_full_name: string;
          p_locale: string;
          p_timezone: string;
        };
        Returns: undefined;
      };
      get_budget_status: {
        Args: { p_month: string };
        Returns: {
          budget_cents: number;
          category_color: string;
          category_id: string;
          category_name: string;
          spent_cents: number;
        }[];
      };
      get_category_breakdown: {
        Args: { p_month: string; p_type: string };
        Returns: {
          amount_cents: number;
          category_color: string;
          category_id: string;
          category_name: string;
        }[];
      };
      get_category_history: {
        Args: { p_category_id: string; p_months?: number };
        Returns: {
          budget_cents: number;
          month: string;
          spent_cents: number;
        }[];
      };
      get_daily_spend: {
        Args: { p_from: string; p_to: string };
        Returns: {
          amount_cents: number;
          day: string;
        }[];
      };
      get_month_summary_range: {
        Args: { p_from: string; p_to: string };
        Returns: {
          expected_income_cents: number;
          expense_cents: number;
          explicit_saving_cents: number;
          income_cents: number;
          month: string;
          total_budget_cents: number;
          underspend_cents: number;
        }[];
      };
      get_monthly_summary: {
        Args: { p_month: string };
        Returns: {
          total_debt_cents: number;
          total_expense_cents: number;
          total_income_cents: number;
          total_saving_cents: number;
        }[];
      };
      save_monthly_plan: {
        Args: { p_allocations: Json; p_income_cents: number; p_month: string };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
