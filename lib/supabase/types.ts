// Tipe database yang ditulis manual agar sesuai dengan
// supabase/migrations/20261230000000_init.sql + 20261230000100_high_scores.sql.
// (Bisa diganti kapan saja dengan hasil `supabase gen types typescript`.)

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

/** Hasil RPC submit_high_score(p_game_id, p_player_name, p_score). */
export type HighScoreSubmitResult = {
  is_new_high_score: boolean;
  high_score: number | null;
  high_score_holder: string | null;
  previous_score?: number | null;
  previous_holder?: string | null;
};

export type Database = {
  public: {
    Tables: {
      games: {
        Row: {
          id: string;
          title: string;
          slug: string;
          creator: string | null;
          description: string;
          genre: string;
          mode: string;
          html_url: string;
          thumbnail_url: string | null;
          is_featured: boolean;
          is_published: boolean;
          play_count: number;
          rating: number;
          high_score: number | null;
          high_score_holder: string | null;
          high_score_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          slug: string;
          creator?: string | null;
          description: string;
          genre: string;
          mode: string;
          html_url: string;
          thumbnail_url?: string | null;
          is_featured?: boolean;
          is_published?: boolean;
          play_count?: number;
          rating?: number;
          high_score?: number | null;
          high_score_holder?: string | null;
          high_score_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          slug?: string;
          creator?: string | null;
          description?: string;
          genre?: string;
          mode?: string;
          html_url?: string;
          thumbnail_url?: string | null;
          is_featured?: boolean;
          is_published?: boolean;
          play_count?: number;
          rating?: number;
          high_score?: number | null;
          high_score_holder?: string | null;
          high_score_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      increment_play_count: {
        Args: { game_id: string };
        Returns: undefined;
      };
      submit_high_score: {
        Args: { p_game_id: string; p_player_name: string; p_score: number };
        Returns: HighScoreSubmitResult;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Game = Database["public"]["Tables"]["games"]["Row"];
export type GameInsert = Database["public"]["Tables"]["games"]["Insert"];
export type GameUpdate = Database["public"]["Tables"]["games"]["Update"];
