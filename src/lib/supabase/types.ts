export type Database = {
  public: {
    Tables: {
      players: {
        Row: {
          id: string;
          name: string;
          group_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          group_id?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          group_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      sessions: {
        Row: {
          id: string;
          group_id: string;
          date: string;
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          group_id?: string;
          date?: string;
          note?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          date?: string;
          note?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      session_entries: {
        Row: {
          id: string;
          session_id: string;
          player_id: string;
          buy_in_chips: number;
          addon_chips: number;
          final_chips: number;
          net_dollars: number;
        };
        Insert: {
          id?: string;
          session_id: string;
          player_id: string;
          buy_in_chips?: number;
          addon_chips?: number;
          final_chips: number;
          net_dollars: number;
        };
        Update: {
          id?: string;
          session_id?: string;
          player_id?: string;
          buy_in_chips?: number;
          addon_chips?: number;
          final_chips?: number;
          net_dollars?: number;
        };
        Relationships: [
          {
            foreignKeyName: "session_entries_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "session_entries_player_id_fkey";
            columns: ["player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      settlements: {
        Row: {
          id: string;
          session_id: string;
          from_player_id: string;
          to_player_id: string;
          amount: number;
          is_settled: boolean;
        };
        Insert: {
          id?: string;
          session_id: string;
          from_player_id: string;
          to_player_id: string;
          amount: number;
          is_settled?: boolean;
        };
        Update: {
          id?: string;
          session_id?: string;
          from_player_id?: string;
          to_player_id?: string;
          amount?: number;
          is_settled?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "settlements_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "settlements_from_player_id_fkey";
            columns: ["from_player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "settlements_to_player_id_fkey";
            columns: ["to_player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: {
          id: string;
          group_id: string;
          from_player_id: string;
          to_player_id: string;
          amount: number;
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          group_id?: string;
          from_player_id: string;
          to_player_id: string;
          amount: number;
          note?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          from_player_id?: string;
          to_player_id?: string;
          amount?: number;
          note?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payments_from_player_id_fkey";
            columns: ["from_player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payments_to_player_id_fkey";
            columns: ["to_player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
  };
};
