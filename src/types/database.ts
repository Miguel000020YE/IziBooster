export type UserRole = "customer" | "admin" | "reseller";

export type Currency = "XOF" | "USD";

export type SmmPlatform =
  | "tiktok"
  | "instagram"
  | "facebook"
  | "telegram"
  | "youtube"
  | "whatsapp"
  | "x";

export type OrderStatus =
  | "pending"
  | "processing"
  | "in_progress"
  | "completed"
  | "partial"
  | "canceled";

export type RefillStatus = "none" | "requested" | "refilled" | "rejected";

export type TransactionType =
  | "deposit"
  | "order_payment"
  | "refund"
  | "referral_commission";

export type TransactionStatus = "pending" | "completed" | "failed";

export type TicketStatus = "open" | "answered" | "closed";

export type PaymentGatewayKind = "feexpay" | "fedapay" | "cinetpay" | "manual";

export type AnnouncementSeverity = "info" | "warning" | "success";

export type AdminEmailStatus = "sent" | "failed";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string | null;
          full_name: string | null;
          role: UserRole;
          balance_xof: number;
          balance_usd: number;
          referral_code: string;
          referred_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email?: string | null;
          full_name?: string | null;
          role?: UserRole;
          balance_xof?: number;
          balance_usd?: number;
          referral_code: string;
          referred_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string | null;
          full_name?: string | null;
          role?: UserRole;
          balance_xof?: number;
          balance_usd?: number;
          referral_code?: string;
          referred_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_referred_by_fkey";
            columns: ["referred_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      smm_providers: {
        Row: {
          id: string;
          name: string;
          api_url: string;
          api_key: string;
          balance: number;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          api_url: string;
          api_key: string;
          balance?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          api_url?: string;
          api_key?: string;
          balance?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      services: {
        Row: {
          id: string;
          provider_id: string | null;
          provider_service_id: string;
          platform: SmmPlatform;
          category: string;
          name: string;
          description: string | null;
          cost_rate: number;
          sale_rate_xof: number;
          sale_rate_usd: number;
          min_quantity: number;
          max_quantity: number;
          refill_available: boolean;
          average_speed: string | null;
          link_regex: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          provider_id?: string | null;
          provider_service_id: string;
          platform: SmmPlatform;
          category: string;
          name: string;
          description?: string | null;
          cost_rate: number;
          sale_rate_xof: number;
          sale_rate_usd: number;
          min_quantity?: number;
          max_quantity?: number;
          refill_available?: boolean;
          average_speed?: string | null;
          link_regex?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          provider_id?: string | null;
          provider_service_id?: string;
          platform?: SmmPlatform;
          category?: string;
          name?: string;
          description?: string | null;
          cost_rate?: number;
          sale_rate_xof?: number;
          sale_rate_usd?: number;
          min_quantity?: number;
          max_quantity?: number;
          refill_available?: boolean;
          average_speed?: string | null;
          link_regex?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "services_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "smm_providers";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          id: string;
          user_id: string | null;
          service_id: string | null;
          external_order_id: string | null;
          target_url: string;
          quantity: number;
          amount_charged: number;
          currency: Currency;
          status: OrderStatus;
          start_count: number;
          remains: number;
          refill_status: RefillStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          service_id?: string | null;
          external_order_id?: string | null;
          target_url: string;
          quantity: number;
          amount_charged: number;
          currency?: Currency;
          status?: OrderStatus;
          start_count?: number;
          remains?: number;
          refill_status?: RefillStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          service_id?: string | null;
          external_order_id?: string | null;
          target_url?: string;
          quantity?: number;
          amount_charged?: number;
          currency?: Currency;
          status?: OrderStatus;
          start_count?: number;
          remains?: number;
          refill_status?: RefillStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "orders_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
      transactions: {
        Row: {
          id: string;
          user_id: string | null;
          type: TransactionType;
          amount: number;
          currency: Currency;
          payment_method: string | null;
          payment_gateway: string | null;
          gateway_reference: string | null;
          status: TransactionStatus;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          type: TransactionType;
          amount: number;
          currency?: Currency;
          payment_method?: string | null;
          payment_gateway?: string | null;
          gateway_reference?: string | null;
          status?: TransactionStatus;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          type?: TransactionType;
          amount?: number;
          currency?: Currency;
          payment_method?: string | null;
          payment_gateway?: string | null;
          gateway_reference?: string | null;
          status?: TransactionStatus;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "transactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      support_tickets: {
        Row: {
          id: string;
          user_id: string | null;
          order_ids: string | null;
          subject: string;
          message: string;
          attachment_url: string | null;
          status: TicketStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          order_ids?: string | null;
          subject: string;
          message: string;
          attachment_url?: string | null;
          status?: TicketStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          order_ids?: string | null;
          subject?: string;
          message?: string;
          attachment_url?: string | null;
          status?: TicketStatus;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "support_tickets_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      site_visits: {
        Row: {
          id: string;
          session_id: string;
          country_code: string;
          path: string;
          user_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          country_code?: string;
          path?: string;
          user_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          country_code?: string;
          path?: string;
          user_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      payment_methods: {
        Row: {
          id: string;
          code: string;
          label: string;
          gateway: PaymentGatewayKind;
          requires_phone: boolean;
          instructions: string | null;
          config: Json;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          label: string;
          gateway: PaymentGatewayKind;
          requires_phone?: boolean;
          instructions?: string | null;
          config?: Json;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          label?: string;
          gateway?: PaymentGatewayKind;
          requires_phone?: boolean;
          instructions?: string | null;
          config?: Json;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      announcements: {
        Row: {
          id: string;
          title: string;
          message: string;
          severity: AnnouncementSeverity;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          message: string;
          severity?: AnnouncementSeverity;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          message?: string;
          severity?: AnnouncementSeverity;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      admin_emails: {
        Row: {
          id: string;
          recipient_user_id: string | null;
          recipient_email: string;
          recipient_name: string | null;
          sender_email: string;
          subject: string;
          message: string;
          provider: string;
          status: AdminEmailStatus;
          error_message: string | null;
          sent_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          recipient_user_id?: string | null;
          recipient_email: string;
          recipient_name?: string | null;
          sender_email: string;
          subject: string;
          message: string;
          provider?: string;
          status?: AdminEmailStatus;
          error_message?: string | null;
          sent_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          recipient_user_id?: string | null;
          recipient_email?: string;
          recipient_name?: string | null;
          sender_email?: string;
          subject?: string;
          message?: string;
          provider?: string;
          status?: AdminEmailStatus;
          error_message?: string | null;
          sent_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      credit_wallet_from_deposit: {
        Args: {
          p_gateway_reference: string;
          p_commission_rate?: number;
        };
        Returns: Json;
      };
      place_order_debit: {
        Args: {
          p_user_id: string;
          p_service_id: string;
          p_target_url: string;
          p_quantity: number;
          p_amount: number;
          p_currency?: string;
        };
        Returns: Json;
      };
      sync_order_status_with_refund: {
        Args: {
          p_order_id: string;
          p_new_status: string;
          p_start_count: number;
          p_remains: number;
        };
        Returns: Json;
      };
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
