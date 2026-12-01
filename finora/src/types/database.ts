export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id:                  string
          full_name:           string | null
          avatar_url:          string | null
          phone:               string | null
          country:             string
          default_currency:    string
          onboarding_complete: boolean
          created_at:          string
          updated_at:          string
        }
        Insert: {
          id:                   string
          full_name?:           string | null
          avatar_url?:          string | null
          phone?:               string | null
          country?:             string
          default_currency?:    string
          onboarding_complete?: boolean
          created_at?:          string
          updated_at?:          string
        }
        Update: {
          full_name?:           string | null
          avatar_url?:          string | null
          phone?:               string | null
          country?:             string
          default_currency?:    string
          onboarding_complete?: boolean
          updated_at?:          string
        }
      }
      accounts: {
        Row: {
          id:              string
          user_id:         string
          name:            string
          type:            'bank' | 'cash' | 'mobile_money' | 'investment' | 'credit'
          currency:        string
          opening_balance: string
          color:           string | null
          icon:            string | null
          is_archived:     boolean
          created_at:      string
          updated_at:      string
        }
        Insert: {
          id?:              string
          user_id:          string
          name:             string
          type:             'bank' | 'cash' | 'mobile_money' | 'investment' | 'credit'
          currency:         string
          opening_balance?: string
          color?:           string | null
          icon?:            string | null
          is_archived?:     boolean
          created_at?:      string
          updated_at?:      string
        }
        Update: {
          name?:            string
          type?:            'bank' | 'cash' | 'mobile_money' | 'investment' | 'credit'
          currency?:        string
          opening_balance?: string
          color?:           string | null
          icon?:            string | null
          is_archived?:     boolean
          updated_at?:      string
        }
      }
      transactions: {
        Row: {
          id:                  string
          user_id:             string
          account_id:          string
          type:                'income' | 'expense'
          amount:              string
          currency:            string
          account_amount:      string
          account_currency:    string
          account_rate_id:     string | null
          manual_account_rate: string | null
          category:            string
          note:                string | null
          date:                string
          recurring_bill_id:   string | null
          created_at:          string
          updated_at:          string
        }
        Insert: {
          id?:                  string
          user_id:              string
          account_id:           string
          type:                 'income' | 'expense'
          amount:               string
          currency:             string
          account_amount:       string
          account_currency:     string
          account_rate_id?:     string | null
          manual_account_rate?: string | null
          category:             string
          note?:                string | null
          date:                 string
          recurring_bill_id?:   string | null
          created_at?:          string
          updated_at?:          string
        }
        Update: {
          type?:                'income' | 'expense'
          amount?:              string
          currency?:            string
          account_amount?:      string
          account_currency?:    string
          account_rate_id?:     string | null
          manual_account_rate?: string | null
          category?:            string
          note?:                string | null
          date?:                string
          recurring_bill_id?:   string | null
          updated_at?:          string
        }
      }
      transfers: {
        Row: {
          id:              string
          user_id:         string
          from_account_id: string
          to_account_id:   string
          from_amount:     string
          from_currency:   string
          to_amount:       string
          to_currency:     string
          rate_id:         string | null
          manual_rate:     string | null
          note:            string | null
          date:            string
          created_at:      string
          updated_at:      string
        }
        Insert: {
          id?:              string
          user_id:          string
          from_account_id:  string
          to_account_id:    string
          from_amount:      string
          from_currency:    string
          to_amount:        string
          to_currency:      string
          rate_id?:         string | null
          manual_rate?:     string | null
          note?:            string | null
          date:             string
          created_at?:      string
          updated_at?:      string
        }
        Update: {
          from_amount?:  string
          to_amount?:    string
          rate_id?:      string | null
          manual_rate?:  string | null
          note?:         string | null
          date?:         string
          updated_at?:   string
        }
      }
      budgets: {
        Row: {
          id:           string
          user_id:      string
          category:     string
          limit_amount: string
          currency:     string
          period:       'weekly' | 'monthly'
          start_date:   string
          end_date:     string
          created_at:   string
          updated_at:   string
        }
        Insert: {
          id?:          string
          user_id:      string
          category:     string
          limit_amount: string
          currency:     string
          period:       'weekly' | 'monthly'
          start_date:   string
          end_date:     string
          created_at?:  string
          updated_at?:  string
        }
        Update: {
          category?:     string
          limit_amount?: string
          currency?:     string
          period?:       'weekly' | 'monthly'
          start_date?:   string
          end_date?:     string
          updated_at?:   string
        }
      }
      savings_goals: {
        Row: {
          id:             string
          user_id:        string
          name:           string
          target_amount:  string
          current_amount: string
          currency:       string
          target_date:    string | null
          color:          string | null
          icon:           string | null
          is_complete:    boolean
          created_at:     string
          updated_at:     string
        }
        Insert: {
          id?:             string
          user_id:         string
          name:            string
          target_amount:   string
          current_amount?: string
          currency:        string
          target_date?:    string | null
          color?:          string | null
          icon?:           string | null
          is_complete?:    boolean
          created_at?:     string
          updated_at?:     string
        }
        Update: {
          name?:           string
          target_amount?:  string
          current_amount?: string
          currency?:       string
          target_date?:    string | null
          color?:          string | null
          icon?:           string | null
          is_complete?:    boolean
          updated_at?:     string
        }
      }
      recurring_bills: {
        Row: {
          id:            string
          user_id:       string
          name:          string
          amount:        string
          currency:      string
          frequency:     'daily' | 'weekly' | 'monthly' | 'yearly'
          next_due_date: string
          category:      string
          account_id:    string | null
          is_active:     boolean
          created_at:    string
          updated_at:    string
        }
        Insert: {
          id?:            string
          user_id:        string
          name:           string
          amount:         string
          currency:       string
          frequency:      'daily' | 'weekly' | 'monthly' | 'yearly'
          next_due_date:  string
          category:       string
          account_id?:    string | null
          is_active?:     boolean
          created_at?:    string
          updated_at?:    string
        }
        Update: {
          name?:          string
          amount?:        string
          currency?:      string
          frequency?:     'daily' | 'weekly' | 'monthly' | 'yearly'
          next_due_date?: string
          category?:      string
          account_id?:    string | null
          is_active?:     boolean
          updated_at?:    string
        }
      }
      daily_limits: {
        Row: {
          id:               string
          user_id:          string
          limit_amount:     string
          currency:         string
          alert_at_percent: number
          is_active:        boolean
          created_at:       string
          updated_at:       string
        }
        Insert: {
          id?:               string
          user_id:           string
          limit_amount:      string
          currency:          string
          alert_at_percent?: number
          is_active?:        boolean
          created_at?:       string
          updated_at?:       string
        }
        Update: {
          limit_amount?:     string
          currency?:         string
          alert_at_percent?: number
          is_active?:        boolean
          updated_at?:       string
        }
      }
      notifications: {
        Row: {
          id:         string
          user_id:    string
          type:       'budget_alert' | 'bill_reminder' | 'goal_milestone' | 'daily_limit_alert'
          title:      string
          body:       string
          is_read:    boolean
          related_id: string | null
          created_at: string
        }
        Insert: {
          id?:         string
          user_id:     string
          type:        'budget_alert' | 'bill_reminder' | 'goal_milestone' | 'daily_limit_alert'
          title:       string
          body:        string
          is_read?:    boolean
          related_id?: string | null
          created_at?: string
        }
        Update: {
          is_read?: boolean
        }
      }
      exchange_rates: {
        Row: {
          id:             string
          from_currency:  string
          to_currency:    string
          rate:           string
          effective_date: string
          source:         string
          fetched_at:     string
          is_approved:    boolean
          owner_user_id:  string | null
          created_at:     string
        }
        Insert: {
          id?:             string
          from_currency:   string
          to_currency:     string
          rate:            string
          effective_date:  string
          source:          string
          fetched_at?:     string
          is_approved?:    boolean
          owner_user_id?:  string | null
          created_at?:     string
        }
        Update: {
          rate?:      string
          fetched_at?: string
        }
      }
    }
    Functions: {
      get_rate_for_date: {
        Args: {
          p_from_currency: string
          p_to_currency:   string
          p_date:          string
        }
        Returns: number | null
      }
      insert_manual_rate: {
        Args: {
          p_from_currency:  string
          p_to_currency:    string
          p_rate:           number
          p_effective_date: string
        }
        Returns: string
      }
    }
  }
}

// ── Convenience type aliases ──────────────────────────────────────────────────

export type Profile       = Database['public']['Tables']['profiles']['Row']
export type Account       = Database['public']['Tables']['accounts']['Row']
export type Transaction   = Database['public']['Tables']['transactions']['Row']
export type Transfer      = Database['public']['Tables']['transfers']['Row']
export type Budget        = Database['public']['Tables']['budgets']['Row']
export type SavingsGoal   = Database['public']['Tables']['savings_goals']['Row']
export type RecurringBill = Database['public']['Tables']['recurring_bills']['Row']
export type DailyLimit    = Database['public']['Tables']['daily_limits']['Row']
export type Notification  = Database['public']['Tables']['notifications']['Row']
export type ExchangeRate  = Database['public']['Tables']['exchange_rates']['Row']

export type AccountType      = Account['type']
export type TransactionType  = Transaction['type']
export type BudgetPeriod     = Budget['period']
export type BillFrequency    = RecurringBill['frequency']
export type NotificationType = Notification['type']
