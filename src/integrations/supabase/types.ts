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
      coin_requests: {
        Row: {
          admin_note: string | null
          amount: number
          created_at: string
          id: string
          note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount: number
          created_at?: string
          id?: string
          note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          amount?: number
          created_at?: string
          id?: string
          note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coin_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coin_transactions: {
        Row: {
          amount: number
          balance_after: number
          created_at: string
          id: string
          kind: string
          note: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          created_at?: string
          id?: string
          kind: string
          note?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          created_at?: string
          id?: string
          kind?: string
          note?: string | null
          user_id?: string
        }
        Relationships: []
      }
      coin_withdraw_requests: {
        Row: {
          admin_note: string | null
          amount: number
          created_at: string
          id: string
          note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount: number
          created_at?: string
          id?: string
          note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          amount?: number
          created_at?: string
          id?: string
          note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coin_withdraw_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          created_at: string
          game_id: number | null
          game_key: string | null
          game_type: string
          id: string
          provider: string
          thumbnail: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_id?: number | null
          game_key?: string | null
          game_type?: string
          id?: string
          provider?: string
          thumbnail?: string | null
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          game_id?: number | null
          game_key?: string | null
          game_type?: string
          id?: string
          provider?: string
          thumbnail?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      game_apis: {
        Row: {
          api_key: string | null
          auth_name: string
          auth_type: string
          base_url: string
          created_at: string
          enabled: boolean
          extra_headers: NonNullable<Json>
          field_id: string
          field_provider: string
          field_thumbnail: string
          field_title: string
          field_type: string
          has_key: boolean | null
          id: string
          kind: string
          launch_body: Json | null
          launch_method: string
          launch_path: string
          launch_url_path: string
          list_body: Json | null
          list_items_path: string
          list_method: string
          list_path: string
          name: string
          notes: string | null
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          api_key?: string | null
          auth_name?: string
          auth_type?: string
          base_url?: string
          created_at?: string
          enabled?: boolean
          extra_headers?: NonNullable<Json>
          field_id?: string
          field_provider?: string
          field_thumbnail?: string
          field_title?: string
          field_type?: string
          has_key?: never
          id?: string
          kind?: string
          launch_body?: Json | null
          launch_method?: string
          launch_path?: string
          launch_url_path?: string
          list_body?: Json | null
          list_items_path?: string
          list_method?: string
          list_path?: string
          name: string
          notes?: string | null
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          api_key?: string | null
          auth_name?: string
          auth_type?: string
          base_url?: string
          created_at?: string
          enabled?: boolean
          extra_headers?: NonNullable<Json>
          field_id?: string
          field_provider?: string
          field_thumbnail?: string
          field_title?: string
          field_type?: string
          has_key?: never
          id?: string
          kind?: string
          launch_body?: Json | null
          launch_method?: string
          launch_path?: string
          launch_url_path?: string
          list_body?: Json | null
          list_items_path?: string
          list_method?: string
          list_path?: string
          name?: string
          notes?: string | null
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      game_plays: {
        Row: {
          created_at: string
          game_id: number | null
          game_key: string | null
          game_type: string
          id: string
          provider: string
          thumbnail: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_id?: number | null
          game_key?: string | null
          game_type?: string
          id?: string
          provider?: string
          thumbnail?: string | null
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          game_id?: number | null
          game_key?: string | null
          game_type?: string
          id?: string
          provider?: string
          thumbnail?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      game_settings: {
        Row: {
          featured: boolean
          game_key: string
          hidden: boolean
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          featured?: boolean
          game_key: string
          hidden?: boolean
          title?: string
          updated_at?: string
        }
        Update: {
          featured?: boolean
          game_key?: string
          hidden?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          admin_note: string | null
          checkin_streak: number
          coins: number
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          facebook_id: string | null
          google_id: string | null
          id: string
          invite_code: string
          invited_by: string | null
          is_blocked: boolean
          last_checkin: string | null
          nickname: string
          phone: string
          updated_at: string
          vip_level: number
          whatsapp: string | null
          withdrawer_name: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          checkin_streak?: number
          coins?: number
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          facebook_id?: string | null
          google_id?: string | null
          id: string
          invite_code?: string
          invited_by?: string | null
          is_blocked?: boolean
          last_checkin?: string | null
          nickname?: string
          phone?: string
          updated_at?: string
          vip_level?: number
          whatsapp?: string | null
          withdrawer_name?: string | null
        }
        Update: {
          admin_note?: string | null
          checkin_streak?: number
          coins?: number
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          facebook_id?: string | null
          google_id?: string | null
          id?: string
          invite_code?: string
          invited_by?: string | null
          is_blocked?: boolean
          last_checkin?: string | null
          nickname?: string
          phone?: string
          updated_at?: string
          vip_level?: number
          whatsapp?: string | null
          withdrawer_name?: string | null
        }
        Relationships: []
      }
      promo_codes: {
        Row: {
          active: boolean
          amount: number
          code: string
          created_at: string
          expires_at: string | null
          max_uses: number | null
          uses: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          amount: number
          code: string
          created_at?: string
          expires_at?: string | null
          max_uses?: number | null
          uses?: number
        }
        Update: {
          active?: boolean
          amount?: number
          code?: string
          created_at?: string
          expires_at?: string | null
          max_uses?: number | null
          uses?: number
        }
        Relationships: []
      }
      provider_settings: {
        Row: {
          created_at: string
          featured: boolean
          hidden: boolean
          logo_url: string | null
          provider_slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          featured?: boolean
          hidden?: boolean
          logo_url?: string | null
          provider_slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          featured?: boolean
          hidden?: boolean
          logo_url?: string | null
          provider_slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          checkin_base: number
          facebook_url: string | null
          id: number
          maintenance: boolean
          maintenance_message: string
          notice: string
          support_email: string | null
          telegram_url: string | null
          topup_max: number
          topup_min: number
          updated_at: string
          welcome_bonus: number
          whatsapp_url: string | null
        }
        ComputedFields: never
        Insert: {
          checkin_base?: number
          facebook_url?: string | null
          id?: number
          maintenance?: boolean
          maintenance_message?: string
          notice?: string
          support_email?: string | null
          telegram_url?: string | null
          topup_max?: number
          topup_min?: number
          updated_at?: string
          welcome_bonus?: number
          whatsapp_url?: string | null
        }
        Update: {
          checkin_base?: number
          facebook_url?: string | null
          id?: number
          maintenance?: boolean
          maintenance_message?: string
          notice?: string
          support_email?: string | null
          telegram_url?: string | null
          topup_max?: number
          topup_min?: number
          updated_at?: string
          welcome_bonus?: number
          whatsapp_url?: string | null
        }
        Relationships: []
      }
      support_conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string | null
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          status?: string
          subject?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_conversations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      support_messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "support_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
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
      site_settings_public: {
        Row: {
          checkin_base: number | null
          facebook_url: string | null
          id: number | null
          maintenance: boolean | null
          maintenance_message: string | null
          notice: string | null
          telegram_url: string | null
          topup_max: number | null
          topup_min: number | null
          updated_at: string | null
          welcome_bonus: number | null
          whatsapp_url: string | null
        }
        ComputedFields: never
        Insert: {
          checkin_base?: number | null
          facebook_url?: string | null
          id?: number | null
          maintenance?: boolean | null
          maintenance_message?: string | null
          notice?: string | null
          telegram_url?: string | null
          topup_max?: number | null
          topup_min?: number | null
          updated_at?: string | null
          welcome_bonus?: number | null
          whatsapp_url?: string | null
        }
        Update: {
          checkin_base?: number | null
          facebook_url?: string | null
          id?: number | null
          maintenance?: boolean | null
          maintenance_message?: string | null
          notice?: string | null
          telegram_url?: string | null
          topup_max?: number | null
          topup_min?: number | null
          updated_at?: string | null
          welcome_bonus?: number | null
          whatsapp_url?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      admin_adjust_coins: {
        Args: { _amount: number; _note: string; _user: string }
        Returns: number
      }
      admin_review_coin_request: {
        Args: { _approve: boolean; _note?: string; _request: string }
        Returns: number
      }
      admin_review_coin_withdraw_request: {
        Args: { _approve: boolean; _note?: string; _request: string }
        Returns: number
      }
      admin_set_admin: {
        Args: { _make_admin: boolean; _user: string }
        Returns: undefined
      }
      admin_set_support_status: {
        Args: { _conversation_id: string; _status: string }
        Returns: undefined
      }
      admin_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_update_player: {
        Args: { _blocked: boolean; _note: string; _user: string; _vip: number }
        Returns: undefined
      }
      admin_user_id_by_email: { Args: { _email: string }; Returns: string }
      claim_free_coins: { Args: { _amount: number }; Returns: number }
      daily_checkin: { Args: Record<PropertyKey, never>; Returns: Json }
      get_or_create_support_conversation: {
        Args: { _subject?: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      mark_support_messages_read: {
        Args: { _conversation_id: string }
        Returns: number
      }
      my_invite_count: { Args: Record<PropertyKey, never>; Returns: number }
      redeem_promo: { Args: { _code: string }; Returns: number }
      request_virtual_coin_withdrawal: {
        Args: { _amount: number; _note?: string }
        Returns: string
      }
      request_virtual_coins: {
        Args: { _amount: number; _note?: string }
        Returns: string
      }
      send_support_message: {
        Args: { _body: string; _conversation_id: string }
        Returns: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
        }
        SetofOptions: {
          from: "*"
          to: "support_messages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
