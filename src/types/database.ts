export type UserRole = "candidate" | "recruiter";
export type Difficulty = "easy" | "medium" | "hard";

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          role: UserRole;
          created_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          role?: UserRole;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          role?: UserRole;
          created_at?: string;
        };
      };
      interview_sessions: {
        Row: {
          id: string;
          recruiter_id: string;
          title: string;
          description: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          recruiter_id: string;
          title: string;
          description?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          recruiter_id?: string;
          title?: string;
          description?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
      };
      questions: {
        Row: {
          id: string;
          session_id: string;
          prompt: string;
          difficulty: Difficulty;
          expected_concepts: string[];
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          prompt: string;
          difficulty?: Difficulty;
          expected_concepts?: string[];
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          prompt?: string;
          difficulty?: Difficulty;
          expected_concepts?: string[];
          order_index?: number;
          created_at?: string;
        };
      };
      candidate_attempts: {
        Row: {
          id: string;
          candidate_id: string;
          question_id: string;
          session_id: string;
          code_submitted: string;
          language: string;
          score: number | null;
          feedback: FeedbackResult | null;
          storage_path: string | null;
          submitted_at: string;
        };
        Insert: {
          id?: string;
          candidate_id: string;
          question_id: string;
          session_id: string;
          code_submitted: string;
          language?: string;
          score?: number | null;
          feedback?: FeedbackResult | null;
          storage_path?: string | null;
          submitted_at?: string;
        };
        Update: {
          id?: string;
          candidate_id?: string;
          question_id?: string;
          session_id?: string;
          code_submitted?: string;
          language?: string;
          score?: number | null;
          feedback?: FeedbackResult | null;
          storage_path?: string | null;
          submitted_at?: string;
        };
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      user_role: UserRole;
      difficulty: Difficulty;
    };
  };
}

export interface FeedbackResult {
  score: number;
  strengths: string[];
  improvements: string[];
  summary: string;
  time_complexity?: string;
  space_complexity?: string;
}

export type User = Database["public"]["Tables"]["users"]["Row"];
export type InterviewSession =
  Database["public"]["Tables"]["interview_sessions"]["Row"];
export type Question = Database["public"]["Tables"]["questions"]["Row"];
export type CandidateAttempt =
  Database["public"]["Tables"]["candidate_attempts"]["Row"];
