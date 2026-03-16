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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      checklist_items: {
        Row: {
          description: string | null
          id: string
          is_done: boolean
          metadata: Json | null
          order: number
          parent_item_id: string
          parent_section_id: string | null
          scheduled_time: string | null
          sprint_id: string | null
          status: string
          title: string
          today_date: string | null
          user_id: string
        }
        Insert: {
          description?: string | null
          id?: string
          is_done?: boolean
          metadata?: Json | null
          order?: number
          parent_item_id: string
          parent_section_id?: string | null
          scheduled_time?: string | null
          sprint_id?: string | null
          status?: string
          title: string
          today_date?: string | null
          user_id: string
        }
        Update: {
          description?: string | null
          id?: string
          is_done?: boolean
          metadata?: Json | null
          order?: number
          parent_item_id?: string
          parent_section_id?: string | null
          scheduled_time?: string | null
          sprint_id?: string | null
          status?: string
          title?: string
          today_date?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_items_parent_item_id_fkey"
            columns: ["parent_item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_items_parent_section_id_fkey"
            columns: ["parent_section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_items_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "sprints"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_tasks: {
        Row: {
          category: string | null
          checklist_item_id: string | null
          date: string
          id: string
          is_done: boolean
          order: number
          parent_title: string | null
          scheduled_time: string | null
          template_id: string | null
          title: string
          user_id: string
        }
        Insert: {
          category?: string | null
          checklist_item_id?: string | null
          date: string
          id?: string
          is_done?: boolean
          order?: number
          parent_title?: string | null
          scheduled_time?: string | null
          template_id?: string | null
          title: string
          user_id: string
        }
        Update: {
          category?: string | null
          checklist_item_id?: string | null
          date?: string
          id?: string
          is_done?: boolean
          order?: number
          parent_title?: string | null
          scheduled_time?: string | null
          template_id?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_tasks_checklist_item_id_fkey"
            columns: ["checklist_item_id"]
            isOneToOne: false
            referencedRelation: "checklist_items"
            referencedColumns: ["id"]
          },
        ]
      }
      focus_sessions: {
        Row: {
          completed: boolean
          created_at: string
          duration_seconds: number
          id: string
          session_date: string
          session_type: string
          tag: string
          tree_type: string
          user_id: string
        }
        Insert: {
          completed?: boolean
          created_at?: string
          duration_seconds?: number
          id?: string
          session_date: string
          session_type?: string
          tag?: string
          tree_type?: string
          user_id: string
        }
        Update: {
          completed?: boolean
          created_at?: string
          duration_seconds?: number
          id?: string
          session_date?: string
          session_type?: string
          tag?: string
          tree_type?: string
          user_id?: string
        }
        Relationships: []
      }
      forest_day_state: {
        Row: {
          current_date_label: string
          day_ended: boolean
          day_mode: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          current_date_label: string
          day_ended?: boolean
          day_mode?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          current_date_label?: string
          day_ended?: boolean
          day_mode?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      items: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          project_type: string | null
          source_type: string | null
          source_url: string | null
          tags: string[]
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category: string
          created_at?: string
          description?: string
          id?: string
          project_type?: string | null
          source_type?: string | null
          source_url?: string | null
          tags?: string[]
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          project_type?: string | null
          source_type?: string | null
          source_url?: string | null
          tags?: string[]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notes: {
        Row: {
          content: string
          created_at: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: string
          created_at?: string
          id?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      plan_milestone_items: {
        Row: {
          id: string
          item_id: string | null
          item_type: string
          metadata: Json | null
          milestone_id: string
          order: number
          title: string
          url: string | null
          user_id: string
        }
        Insert: {
          id?: string
          item_id?: string | null
          item_type?: string
          metadata?: Json | null
          milestone_id: string
          order?: number
          title: string
          url?: string | null
          user_id: string
        }
        Update: {
          id?: string
          item_id?: string | null
          item_type?: string
          metadata?: Json | null
          milestone_id?: string
          order?: number
          title?: string
          url?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_milestone_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_milestone_items_milestone_id_fkey"
            columns: ["milestone_id"]
            isOneToOne: false
            referencedRelation: "plan_milestones"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_milestones: {
        Row: {
          created_at: string
          description: string
          id: string
          order: number
          plan_id: string
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string
          id?: string
          order?: number
          plan_id: string
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          order?: number
          plan_id?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_milestones_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          created_at: string
          description: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string
          id?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      project_template_sections: {
        Row: {
          id: string
          order: number
          template_id: string
          title: string
          user_id: string
        }
        Insert: {
          id?: string
          order?: number
          template_id: string
          title: string
          user_id: string
        }
        Update: {
          id?: string
          order?: number
          template_id?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_template_sections_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "project_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      project_template_tasks: {
        Row: {
          id: string
          metadata: Json | null
          order: number
          section_id: string | null
          task_type: string
          template_id: string
          title: string
          url: string | null
          user_id: string
        }
        Insert: {
          id?: string
          metadata?: Json | null
          order?: number
          section_id?: string | null
          task_type?: string
          template_id: string
          title: string
          url?: string | null
          user_id: string
        }
        Update: {
          id?: string
          metadata?: Json | null
          order?: number
          section_id?: string | null
          task_type?: string
          template_id?: string
          title?: string
          url?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_template_tasks_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "project_template_sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_template_tasks_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "project_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      project_templates: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sections: {
        Row: {
          id: string
          item_id: string
          order: number
          title: string
          user_id: string
        }
        Insert: {
          id?: string
          item_id: string
          order?: number
          title: string
          user_id: string
        }
        Update: {
          id?: string
          item_id?: string
          order?: number
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sections_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
        ]
      }
      sprints: {
        Row: {
          created_at: string
          end_date: string | null
          goal: string
          id: string
          start_date: string | null
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          end_date?: string | null
          goal?: string
          id?: string
          start_date?: string | null
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          end_date?: string | null
          goal?: string
          id?: string
          start_date?: string | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      template_tasks: {
        Row: {
          day_of_week: number | null
          id: string
          order: number
          title: string
          type: string
          user_id: string
        }
        Insert: {
          day_of_week?: number | null
          id?: string
          order?: number
          title: string
          type: string
          user_id: string
        }
        Update: {
          day_of_week?: number | null
          id?: string
          order?: number
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      tutor_chat_messages: {
        Row: {
          citations: Json
          content: string
          created_at: string
          id: string
          repo_id: string
          role: string
          user_id: string
        }
        Insert: {
          citations?: Json
          content?: string
          created_at?: string
          id?: string
          repo_id: string
          role?: string
          user_id: string
        }
        Update: {
          citations?: Json
          content?: string
          created_at?: string
          id?: string
          repo_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tutor_chat_messages_repo_id_fkey"
            columns: ["repo_id"]
            isOneToOne: false
            referencedRelation: "tutor_repos"
            referencedColumns: ["id"]
          },
        ]
      }
      tutor_file_summaries: {
        Row: {
          content_preview: string
          created_at: string
          file_path: string
          id: string
          language: string
          repo_id: string
          summary: string
          user_id: string
        }
        Insert: {
          content_preview?: string
          created_at?: string
          file_path: string
          id?: string
          language?: string
          repo_id: string
          summary?: string
          user_id: string
        }
        Update: {
          content_preview?: string
          created_at?: string
          file_path?: string
          id?: string
          language?: string
          repo_id?: string
          summary?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tutor_file_summaries_repo_id_fkey"
            columns: ["repo_id"]
            isOneToOne: false
            referencedRelation: "tutor_repos"
            referencedColumns: ["id"]
          },
        ]
      }
      tutor_repos: {
        Row: {
          architecture_summary: string
          branches: Json
          created_at: string
          current_branch: string
          description: string
          file_tree: Json
          frameworks: Json
          id: string
          languages: Json
          name: string
          owner: string
          repo_url: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          architecture_summary?: string
          branches?: Json
          created_at?: string
          current_branch?: string
          description?: string
          file_tree?: Json
          frameworks?: Json
          id?: string
          languages?: Json
          name: string
          owner: string
          repo_url: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          architecture_summary?: string
          branches?: Json
          created_at?: string
          current_branch?: string
          description?: string
          file_tree?: Json
          frameworks?: Json
          id?: string
          languages?: Json
          name?: string
          owner?: string
          repo_url?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tutor_roadmaps: {
        Row: {
          created_at: string
          id: string
          modules: Json
          repo_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          modules?: Json
          repo_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          modules?: Json
          repo_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tutor_roadmaps_repo_id_fkey"
            columns: ["repo_id"]
            isOneToOne: false
            referencedRelation: "tutor_repos"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
