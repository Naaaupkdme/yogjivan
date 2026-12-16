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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      automation_locks: {
        Row: {
          expires_at: string
          name: string
          owner: string
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          name: string
          owner: string
        }
        Update: {
          expires_at?: string
          name?: string
          owner?: string
        }
        Relationships: []
      }
      automation_settings: {
        Row: {
          dispatch_token: string
          fingerprint_key: string
          id: number
          sheet_enabled: boolean
          sheet_gid: number | null
          sheet_tab: string | null
          spreadsheet_id: string | null
          telegram_chat_id: string | null
          telegram_enabled: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          dispatch_token?: string
          fingerprint_key?: string
          id?: number
          sheet_enabled?: boolean
          sheet_gid?: number | null
          sheet_tab?: string | null
          spreadsheet_id?: string | null
          telegram_chat_id?: string | null
          telegram_enabled?: boolean
          updated_at?: string
        }
        Update: {
          dispatch_token?: string
          fingerprint_key?: string
          id?: number
          sheet_enabled?: boolean
          sheet_gid?: number | null
          sheet_tab?: string | null
          spreadsheet_id?: string | null
          telegram_chat_id?: string | null
          telegram_enabled?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      help_ai_outcomes: {
        Row: {
          count: number
          day: string
          outcome: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          day: string
          outcome: string
        }
        Update: {
          count?: number
          day?: string
          outcome?: string
        }
        Relationships: []
      }
      help_ai_usage: {
        Row: {
          count: number
          day: string
          ip_hash: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          day: string
          ip_hash: string
        }
        Update: {
          count?: number
          day?: string
          ip_hash?: string
        }
        Relationships: []
      }
      help_feedback: {
        Row: {
          created_at: string
          has_contact: boolean
          id: string
          ip_hash: string | null
          kind: string
          lang: string | null
          message: string
          notified_at: string | null
          notify_attempts: number
          notify_error: string | null
          notify_status: string
          page_path: string | null
          reviewed_at: string | null
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          has_contact?: boolean
          id?: string
          ip_hash?: string | null
          kind: string
          lang?: string | null
          message: string
          notified_at?: string | null
          notify_attempts?: number
          notify_error?: string | null
          notify_status?: string
          page_path?: string | null
          reviewed_at?: string | null
          ticket_id?: string
        }
        Update: {
          created_at?: string
          has_contact?: boolean
          id?: string
          ip_hash?: string | null
          kind?: string
          lang?: string | null
          message?: string
          notified_at?: string | null
          notify_attempts?: number
          notify_error?: string | null
          notify_status?: string
          page_path?: string | null
          reviewed_at?: string | null
          ticket_id?: string
        }
        Relationships: []
      }
      help_feedback_contacts: {
        Row: {
          consent_at: string
          contact: string
          created_at: string
          feedback_id: string
        }
        ComputedFields: never
        Insert: {
          consent_at?: string
          contact: string
          created_at?: string
          feedback_id: string
        }
        Update: {
          consent_at?: string
          contact?: string
          created_at?: string
          feedback_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "help_feedback_contacts_feedback_id_fkey"
            columns: ["feedback_id"]
            isOneToOne: true
            referencedRelation: "help_feedback"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_crm_events: {
        Row: {
          action: string
          created_at: string
          crm_lead_id: string
          id: string
          lead_id: string
          note: string | null
          request_id: string
          telegram_chat_id: string
          telegram_user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          crm_lead_id: string
          id?: string
          lead_id: string
          note?: string | null
          request_id: string
          telegram_chat_id: string
          telegram_user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          crm_lead_id?: string
          id?: string
          lead_id?: string
          note?: string | null
          request_id?: string
          telegram_chat_id?: string
          telegram_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_crm_events_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_outbox: {
        Row: {
          created_at: string
          crm_lead_id: string
          lead_id: string
          payload: Json | null
          prepared_at: string | null
          reply_text: string | null
          sheet_last_error: string | null
          sheet_lease_owner: string | null
          sheet_lease_until: string | null
          sheet_next_attempt_at: string
          sheet_retry_count: number
          sheet_row: number | null
          sheet_status: string
          sheet_synced_at: string | null
          telegram_last_error: string | null
          telegram_lease_owner: string | null
          telegram_lease_until: string | null
          telegram_message_id: number | null
          telegram_next_attempt_at: string
          telegram_retry_count: number
          telegram_sent_at: string | null
          telegram_status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crm_lead_id: string
          lead_id: string
          payload?: Json | null
          prepared_at?: string | null
          reply_text?: string | null
          sheet_last_error?: string | null
          sheet_lease_owner?: string | null
          sheet_lease_until?: string | null
          sheet_next_attempt_at?: string
          sheet_retry_count?: number
          sheet_row?: number | null
          sheet_status?: string
          sheet_synced_at?: string | null
          telegram_last_error?: string | null
          telegram_lease_owner?: string | null
          telegram_lease_until?: string | null
          telegram_message_id?: number | null
          telegram_next_attempt_at?: string
          telegram_retry_count?: number
          telegram_sent_at?: string | null
          telegram_status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          crm_lead_id?: string
          lead_id?: string
          payload?: Json | null
          prepared_at?: string | null
          reply_text?: string | null
          sheet_last_error?: string | null
          sheet_lease_owner?: string | null
          sheet_lease_until?: string | null
          sheet_next_attempt_at?: string
          sheet_retry_count?: number
          sheet_row?: number | null
          sheet_status?: string
          sheet_synced_at?: string | null
          telegram_last_error?: string | null
          telegram_lease_owner?: string | null
          telegram_lease_until?: string | null
          telegram_message_id?: number | null
          telegram_next_attempt_at?: string
          telegram_retry_count?: number
          telegram_sent_at?: string | null
          telegram_status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_outbox_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: true
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_submission_attempts: {
        Row: {
          contact_fps: string[]
          created_at: string
          expires_at: string
          id: string
          idem_key: string | null
          ip_fp: string | null
          lead_id: string | null
          outcome: string
          payload_hash: string | null
          reason: string | null
          session_fp: string | null
          source: string | null
        }
        ComputedFields: never
        Insert: {
          contact_fps?: string[]
          created_at?: string
          expires_at?: string
          id?: string
          idem_key?: string | null
          ip_fp?: string | null
          lead_id?: string | null
          outcome: string
          payload_hash?: string | null
          reason?: string | null
          session_fp?: string | null
          source?: string | null
        }
        Update: {
          contact_fps?: string[]
          created_at?: string
          expires_at?: string
          id?: string
          idem_key?: string | null
          ip_fp?: string | null
          lead_id?: string | null
          outcome?: string
          payload_hash?: string | null
          reason?: string | null
          session_fp?: string | null
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_submission_attempts_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_submission_blocks: {
        Row: {
          blocked_until: string
          created_at: string
          id: string
          ip_fp: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          blocked_until: string
          created_at?: string
          id?: string
          ip_fp: string
          reason: string
        }
        Update: {
          blocked_until?: string
          created_at?: string
          id?: string
          ip_fp?: string
          reason?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          archived: boolean
          archived_at: string | null
          country_code: string | null
          created_at: string
          crm_lead_id: string | null
          crm_status: string | null
          crm_status_updated_at: string | null
          crm_updated_by: string | null
          email: string | null
          experience_level: string | null
          goals: string[] | null
          health_notes: string | null
          health_present: boolean | null
          health_tags: string[] | null
          id: string
          meta: Json | null
          mobile_number: string | null
          name: string
          phone_normalized_at: string | null
          phone_original: string | null
          phone_validation: string | null
          preferred_experience: string | null
          preferred_time: string | null
          session_id: string | null
          source: string | null
          status: string
          updated_at: string
          whatsapp: string
          whatsapp_full_number: string | null
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          archived_at?: string | null
          country_code?: string | null
          created_at?: string
          crm_lead_id?: string | null
          crm_status?: string | null
          crm_status_updated_at?: string | null
          crm_updated_by?: string | null
          email?: string | null
          experience_level?: string | null
          goals?: string[] | null
          health_notes?: string | null
          health_present?: never
          health_tags?: string[] | null
          id?: string
          meta?: Json | null
          mobile_number?: string | null
          name: string
          phone_normalized_at?: string | null
          phone_original?: string | null
          phone_validation?: string | null
          preferred_experience?: string | null
          preferred_time?: string | null
          session_id?: string | null
          source?: string | null
          status?: string
          updated_at?: string
          whatsapp: string
          whatsapp_full_number?: string | null
        }
        Update: {
          archived?: boolean
          archived_at?: string | null
          country_code?: string | null
          created_at?: string
          crm_lead_id?: string | null
          crm_status?: string | null
          crm_status_updated_at?: string | null
          crm_updated_by?: string | null
          email?: string | null
          experience_level?: string | null
          goals?: string[] | null
          health_notes?: string | null
          health_present?: never
          health_tags?: string[] | null
          id?: string
          meta?: Json | null
          mobile_number?: string | null
          name?: string
          phone_normalized_at?: string | null
          phone_original?: string | null
          phone_validation?: string | null
          preferred_experience?: string | null
          preferred_time?: string | null
          session_id?: string | null
          source?: string | null
          status?: string
          updated_at?: string
          whatsapp?: string
          whatsapp_full_number?: string | null
        }
        Relationships: []
      }
      recruitment_job_roles: {
        Row: {
          date_posted: string | null
          openings: number
          slug: string
          status: Database["public"]["Enums"]["job_role_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          date_posted?: string | null
          openings?: number
          slug: string
          status?: Database["public"]["Enums"]["job_role_status"]
          title: string
          updated_at?: string
        }
        Update: {
          date_posted?: string | null
          openings?: number
          slug?: string
          status?: Database["public"]["Enums"]["job_role_status"]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      recruitment_settings: {
        Row: {
          id: number
          receipt_email_enabled: boolean
          retention_days: number | null
          retention_policy: string | null
          reviewers_nominated: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          receipt_email_enabled?: boolean
          retention_days?: number | null
          retention_policy?: string | null
          reviewers_nominated?: boolean
          updated_at?: string
        }
        Update: {
          id?: number
          receipt_email_enabled?: boolean
          retention_days?: number | null
          retention_policy?: string | null
          reviewers_nominated?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      recruitment_staff_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["recruitment_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["recruitment_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["recruitment_role"]
          user_id?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      teacher_application_attempts: {
        Row: {
          created_at: string
          id: number
          ip_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          ip_hash: string
        }
        Update: {
          created_at?: string
          id?: number
          ip_hash?: string
        }
        Relationships: []
      }
      teacher_application_events: {
        Row: {
          action: string
          actor: string | null
          application_id: string
          created_at: string
          from_status: Database["public"]["Enums"]["application_status"] | null
          id: string
          to_status: Database["public"]["Enums"]["application_status"] | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          application_id: string
          created_at?: string
          from_status?: Database["public"]["Enums"]["application_status"] | null
          id?: string
          to_status?: Database["public"]["Enums"]["application_status"] | null
        }
        Update: {
          action?: string
          actor?: string | null
          application_id?: string
          created_at?: string
          from_status?: Database["public"]["Enums"]["application_status"] | null
          id?: string
          to_status?: Database["public"]["Enums"]["application_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "teacher_application_events_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "teacher_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_application_notes: {
        Row: {
          application_id: string
          author: string
          body: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          application_id: string
          author?: string
          body: string
          created_at?: string
          id?: string
        }
        Update: {
          application_id?: string
          author?: string
          body?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_application_notes_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "teacher_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_applications: {
        Row: {
          answers: NonNullable<Json>
          assigned_reviewer: string | null
          attribution: NonNullable<Json>
          created_at: string
          eligibility_flags: string[]
          email: string
          full_name: string
          future_vacancies_consent: boolean
          id: string
          idempotency_key: string
          interview_at: string | null
          notice_acknowledged_at: string
          notice_version: string
          payload_hash: string
          receipt_status: string
          reference: string
          role_slug: string
          score_demo: number | null
          score_english: number | null
          score_knowledge: number | null
          score_professionalism: number | null
          score_safety: number | null
          score_setup: number | null
          status: Database["public"]["Enums"]["application_status"]
          updated_at: string
          verification: NonNullable<Json>
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          assigned_reviewer?: string | null
          attribution?: NonNullable<Json>
          created_at?: string
          eligibility_flags?: string[]
          email: string
          full_name: string
          future_vacancies_consent?: boolean
          id?: string
          idempotency_key: string
          interview_at?: string | null
          notice_acknowledged_at: string
          notice_version: string
          payload_hash: string
          receipt_status?: string
          reference: string
          role_slug: string
          score_demo?: number | null
          score_english?: number | null
          score_knowledge?: number | null
          score_professionalism?: number | null
          score_safety?: number | null
          score_setup?: number | null
          status?: Database["public"]["Enums"]["application_status"]
          updated_at?: string
          verification?: NonNullable<Json>
          whatsapp: string
        }
        Update: {
          answers?: NonNullable<Json>
          assigned_reviewer?: string | null
          attribution?: NonNullable<Json>
          created_at?: string
          eligibility_flags?: string[]
          email?: string
          full_name?: string
          future_vacancies_consent?: boolean
          id?: string
          idempotency_key?: string
          interview_at?: string | null
          notice_acknowledged_at?: string
          notice_version?: string
          payload_hash?: string
          receipt_status?: string
          reference?: string
          role_slug?: string
          score_demo?: number | null
          score_english?: number | null
          score_knowledge?: number | null
          score_professionalism?: number | null
          score_safety?: number | null
          score_setup?: number | null
          status?: Database["public"]["Enums"]["application_status"]
          updated_at?: string
          verification?: NonNullable<Json>
          whatsapp?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_applications_role_slug_fkey"
            columns: ["role_slug"]
            isOneToOne: false
            referencedRelation: "recruitment_job_roles"
            referencedColumns: ["slug"]
          },
        ]
      }
      whatsapp_clicks: {
        Row: {
          consent: string | null
          created_at: string
          cta_location: string | null
          device_type: string | null
          fbclid: string | null
          gclid: string | null
          id: string
          intent: string
          landing_path: string | null
          market: string | null
          page_path: string | null
          ref: string
          referrer_host: string | null
          session_id: string | null
          timezone: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
        }
        ComputedFields: never
        Insert: {
          consent?: string | null
          created_at?: string
          cta_location?: string | null
          device_type?: string | null
          fbclid?: string | null
          gclid?: string | null
          id?: string
          intent: string
          landing_path?: string | null
          market?: string | null
          page_path?: string | null
          ref: string
          referrer_host?: string | null
          session_id?: string | null
          timezone?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Update: {
          consent?: string | null
          created_at?: string
          cta_location?: string | null
          device_type?: string | null
          fbclid?: string | null
          gclid?: string | null
          id?: string
          intent?: string
          landing_path?: string | null
          market?: string | null
          page_path?: string | null
          ref?: string
          referrer_host?: string | null
          session_id?: string | null
          timezone?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_lead_outbox: {
        Args: {
          p_channel: string
          p_lease_seconds?: number
          p_limit?: number
          p_owner: string
        }
        Returns: {
          created_at: string
          crm_lead_id: string
          lead_id: string
          payload: Json | null
          prepared_at: string | null
          reply_text: string | null
          sheet_last_error: string | null
          sheet_lease_owner: string | null
          sheet_lease_until: string | null
          sheet_next_attempt_at: string
          sheet_retry_count: number
          sheet_row: number | null
          sheet_status: string
          sheet_synced_at: string | null
          telegram_last_error: string | null
          telegram_lease_owner: string | null
          telegram_lease_until: string | null
          telegram_message_id: number | null
          telegram_next_attempt_at: string
          telegram_retry_count: number
          telegram_sent_at: string | null
          telegram_status: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "lead_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      configure_teacher_recruitment: {
        Args: {
          p_date: string
          p_days: number
          p_nominated: boolean
          p_policy: string
          p_status: Database["public"]["Enums"]["job_role_status"]
        }
        Returns: undefined
      }
      crm_apply_action: {
        Args: {
          p_action: string
          p_crm_lead_id: string
          p_note: string
          p_request_id: string
          p_tg_chat: string
          p_tg_user: string
        }
        Returns: Json
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      format_crm_lead_id: { Args: { n: number }; Returns: string }
      has_recruitment_role: {
        Args: {
          _role: Database["public"]["Enums"]["recruitment_role"]
          _user_id: string
        }
        Returns: boolean
      }
      help_ai_outcome: { Args: { p_outcome: string }; Returns: undefined }
      help_ai_take: {
        Args: { p_global_cap: number; p_ip_hash: string; p_user_cap: number }
        Returns: string
      }
      lead_outbox_arm_retry: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      lead_outbox_retry_tick: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      lead_outbox_wake: { Args: Record<PropertyKey, never>; Returns: undefined }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      recover_lead_outbox_leases: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      release_automation_lock: {
        Args: { p_name: string; p_owner: string }
        Returns: undefined
      }
      submit_lead_guarded: {
        Args: {
          p_contact_fps: string[]
          p_idem_key: string
          p_ip_fp: string
          p_lead: Json
          p_now?: string
          p_payload_hash: string
          p_session_fp: string
        }
        Returns: Json
      }
      submit_teacher_application: {
        Args: {
          p_answers: Json
          p_attribution: Json
          p_email: string
          p_flags: string[]
          p_full_name: string
          p_future_consent: boolean
          p_idempotency_key: string
          p_ip_hash: string
          p_notice_version: string
          p_payload_hash: string
          p_reference: string
          p_role_slug: string
          p_whatsapp: string
        }
        Returns: Json
      }
      try_automation_lock: {
        Args: { p_name: string; p_owner: string; p_seconds: number }
        Returns: boolean
      }
      yj_enquiry_service: {
        Args: { experience: string; funnel: string }
        Returns: string
      }
    }
    Enums: {
      application_status:
        | "new"
        | "under_review"
        | "shortlisted"
        | "interview"
        | "demo"
        | "verification"
        | "selected"
        | "on_hold"
        | "not_selected"
        | "withdrawn"
      job_role_status: "open" | "paused" | "closed"
      recruitment_role: "reviewer" | "manager"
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
      application_status: [
        "new",
        "under_review",
        "shortlisted",
        "interview",
        "demo",
        "verification",
        "selected",
        "on_hold",
        "not_selected",
        "withdrawn",
      ],
      job_role_status: ["open", "paused", "closed"],
      recruitment_role: ["reviewer", "manager"],
    },
  },
} as const
