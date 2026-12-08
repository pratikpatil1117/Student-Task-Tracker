export type Cadence = 'daily' | 'weekly' | 'monthly';

export interface Profile extends Record<string, unknown> {
  id: string;
  email: string | null;
  total_credits: number;
  current_streak: number;
  longest_streak: number;
  last_evaluated_date: string | null;
  created_at: string;
}

export interface Task extends Record<string, unknown> {
  id: string;
  user_id: string;
  title: string;
  cadence: Cadence;
  credits: number;
  is_completed: boolean;
  period_key: string;
  completed_at: string | null;
  created_at: string;
}

export interface DailyLog extends Record<string, unknown> {
  id: string;
  user_id: string;
  log_date: string;
  total_daily: number;
  completed_daily: number;
  completion_pct: number;
  goal_met: boolean;
  credits_earned: number;
}

type TableDefinition<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      profiles: TableDefinition<
        Profile,
        Partial<Profile> & Pick<Profile, 'id'>,
        Partial<Profile>
      >;
      tasks: TableDefinition<
        Task,
        Partial<Task> & Pick<Task, 'title' | 'cadence' | 'credits' | 'period_key'>,
        Partial<Task>
      >;
      daily_logs: TableDefinition<
        DailyLog,
        Partial<DailyLog> & Pick<DailyLog, 'log_date'>,
        Partial<DailyLog>
      >;
    };
    Views: Record<string, never>;
    Functions: {
      create_task: {
        Args: { p_title: string; p_cadence: Cadence; p_period_key: string; p_log_date: string };
        Returns: string;
      };
      delete_task: {
        Args: { p_task_id: string; p_log_date: string };
        Returns: undefined;
      };
      refresh_daily_progress: {
        Args: { p_log_date: string };
        Returns: undefined;
      };
      set_task_completion: {
        Args: { p_task_id: string; p_is_completed: boolean; p_log_date: string };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
