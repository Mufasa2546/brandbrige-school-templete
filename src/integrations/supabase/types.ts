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
      academic_years: {
        Row: {
          created_at: string
          end_date: string
          id: string
          is_current: boolean
          name: string
          school_id: string
          start_date: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          is_current?: boolean
          name: string
          school_id: string
          start_date: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          is_current?: boolean
          name?: string
          school_id?: string
          start_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "academic_years_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          active: boolean
          created_at: string
          ends_at: string | null
          id: string
          link_url: string | null
          message: string
          school_id: string
          starts_at: string | null
        }
        Insert: {
          active?: boolean
          created_at?: string
          ends_at?: string | null
          id?: string
          link_url?: string | null
          message: string
          school_id: string
          starts_at?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          ends_at?: string | null
          id?: string
          link_url?: string | null
          message?: string
          school_id?: string
          starts_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "announcements_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      assessments: {
        Row: {
          class_id: string
          created_at: string
          created_by: string | null
          date: string | null
          id: string
          kind: string
          max_score: number
          name: string
          school_id: string
          subject_id: string
          term_id: string | null
          updated_at: string
          weight: number
        }
        Insert: {
          class_id: string
          created_at?: string
          created_by?: string | null
          date?: string | null
          id?: string
          kind?: string
          max_score?: number
          name: string
          school_id: string
          subject_id: string
          term_id?: string | null
          updated_at?: string
          weight?: number
        }
        Update: {
          class_id?: string
          created_at?: string
          created_by?: string | null
          date?: string | null
          id?: string
          kind?: string
          max_score?: number
          name?: string
          school_id?: string
          subject_id?: string
          term_id?: string | null
          updated_at?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "assessments_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "terms"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          class_id: string | null
          created_at: string
          date: string
          id: string
          marked_by: string | null
          note: string | null
          school_id: string
          status: string
          student_id: string
          updated_at: string
        }
        Insert: {
          class_id?: string | null
          created_at?: string
          date: string
          id?: string
          marked_by?: string | null
          note?: string | null
          school_id: string
          status?: string
          student_id: string
          updated_at?: string
        }
        Update: {
          class_id?: string | null
          created_at?: string
          date?: string
          id?: string
          marked_by?: string | null
          note?: string | null
          school_id?: string
          status?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          entity: string | null
          entity_id: string | null
          id: string
          metadata: Json | null
          school_id: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          entity?: string | null
          entity_id?: string | null
          id?: string
          metadata?: Json | null
          school_id?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          entity?: string | null
          entity_id?: string | null
          id?: string
          metadata?: Json | null
          school_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          academic_year_id: string | null
          class_teacher_id: string | null
          created_at: string
          grade_level: string | null
          id: string
          name: string
          school_id: string
          updated_at: string
        }
        Insert: {
          academic_year_id?: string | null
          class_teacher_id?: string | null
          created_at?: string
          grade_level?: string | null
          id?: string
          name: string
          school_id: string
          updated_at?: string
        }
        Update: {
          academic_year_id?: string | null
          class_teacher_id?: string | null
          created_at?: string
          grade_level?: string | null
          id?: string
          name?: string
          school_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "classes_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classes_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          name: string
          school_id: string
          sort_order: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name: string
          school_id: string
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name?: string
          school_id?: string
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "departments_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          file_size_kb: number | null
          file_url: string
          id: string
          school_id: string
          title: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          file_size_kb?: number | null
          file_url: string
          id?: string
          school_id: string
          title: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          file_size_kb?: number | null
          file_url?: string
          id?: string
          school_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          cover_image_url: string | null
          created_at: string
          description: string | null
          ends_at: string | null
          id: string
          location: string | null
          published: boolean
          school_id: string
          starts_at: string
          title: string
          updated_at: string
        }
        Insert: {
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          ends_at?: string | null
          id?: string
          location?: string | null
          published?: boolean
          school_id: string
          starts_at: string
          title: string
          updated_at?: string
        }
        Update: {
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          ends_at?: string | null
          id?: string
          location?: string | null
          published?: boolean
          school_id?: string
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      fee_structures: {
        Row: {
          amount: number
          created_at: string
          currency: string
          grade_level: string | null
          id: string
          name: string
          school_id: string
          term_id: string | null
          updated_at: string
        }
        Insert: {
          amount?: number
          created_at?: string
          currency?: string
          grade_level?: string | null
          id?: string
          name: string
          school_id: string
          term_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          grade_level?: string | null
          id?: string
          name?: string
          school_id?: string
          term_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fee_structures_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fee_structures_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "terms"
            referencedColumns: ["id"]
          },
        ]
      }
      gallery_images: {
        Row: {
          caption: string | null
          category: string | null
          created_at: string
          id: string
          image_url: string
          school_id: string
          sort_order: number | null
        }
        Insert: {
          caption?: string | null
          category?: string | null
          created_at?: string
          id?: string
          image_url: string
          school_id: string
          sort_order?: number | null
        }
        Update: {
          caption?: string | null
          category?: string | null
          created_at?: string
          id?: string
          image_url?: string
          school_id?: string
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "gallery_images_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      guardians: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          is_primary: boolean
          national_id: string | null
          parent_user_id: string | null
          phone: string | null
          relationship: string | null
          school_id: string
          student_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          is_primary?: boolean
          national_id?: string | null
          parent_user_id?: string | null
          phone?: string | null
          relationship?: string | null
          school_id: string
          student_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          is_primary?: boolean
          national_id?: string | null
          parent_user_id?: string | null
          phone?: string | null
          relationship?: string | null
          school_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "guardians_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guardians_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      homework: {
        Row: {
          attachment_path: string | null
          class_id: string
          created_at: string
          due_date: string | null
          id: string
          instructions: string | null
          school_id: string
          subject_id: string
          teacher_id: string
          title: string
          updated_at: string
        }
        Insert: {
          attachment_path?: string | null
          class_id: string
          created_at?: string
          due_date?: string | null
          id?: string
          instructions?: string | null
          school_id: string
          subject_id: string
          teacher_id: string
          title: string
          updated_at?: string
        }
        Update: {
          attachment_path?: string | null
          class_id?: string
          created_at?: string
          due_date?: string | null
          id?: string
          instructions?: string | null
          school_id?: string
          subject_id?: string
          teacher_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "homework_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      homework_submissions: {
        Row: {
          attachment_path: string | null
          created_at: string
          feedback: string | null
          graded_at: string | null
          graded_by: string | null
          homework_id: string
          id: string
          note: string | null
          score: number | null
          status: string
          student_id: string
          submitted_at: string
          updated_at: string
        }
        Insert: {
          attachment_path?: string | null
          created_at?: string
          feedback?: string | null
          graded_at?: string | null
          graded_by?: string | null
          homework_id: string
          id?: string
          note?: string | null
          score?: number | null
          status?: string
          student_id: string
          submitted_at?: string
          updated_at?: string
        }
        Update: {
          attachment_path?: string | null
          created_at?: string
          feedback?: string | null
          graded_at?: string | null
          graded_by?: string | null
          homework_id?: string
          id?: string
          note?: string | null
          score?: number | null
          status?: string
          student_id?: string
          submitted_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "homework_submissions_homework_id_fkey"
            columns: ["homework_id"]
            isOneToOne: false
            referencedRelation: "homework"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_submissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      hostel_assignments: {
        Row: {
          checked_in_on: string
          checked_out_on: string | null
          created_at: string
          hostel_id: string
          id: string
          room_id: string | null
          school_id: string
          student_id: string
        }
        Insert: {
          checked_in_on?: string
          checked_out_on?: string | null
          created_at?: string
          hostel_id: string
          id?: string
          room_id?: string | null
          school_id: string
          student_id: string
        }
        Update: {
          checked_in_on?: string
          checked_out_on?: string | null
          created_at?: string
          hostel_id?: string
          id?: string
          room_id?: string | null
          school_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hostel_assignments_hostel_id_fkey"
            columns: ["hostel_id"]
            isOneToOne: false
            referencedRelation: "hostels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hostel_assignments_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "hostel_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hostel_assignments_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hostel_assignments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      hostel_rooms: {
        Row: {
          capacity: number
          created_at: string
          hostel_id: string
          id: string
          room_number: string
        }
        Insert: {
          capacity?: number
          created_at?: string
          hostel_id: string
          id?: string
          room_number: string
        }
        Update: {
          capacity?: number
          created_at?: string
          hostel_id?: string
          id?: string
          room_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "hostel_rooms_hostel_id_fkey"
            columns: ["hostel_id"]
            isOneToOne: false
            referencedRelation: "hostels"
            referencedColumns: ["id"]
          },
        ]
      }
      hostels: {
        Row: {
          capacity: number
          created_at: string
          gender: string | null
          id: string
          name: string
          school_id: string
          warden_name: string | null
        }
        Insert: {
          capacity?: number
          created_at?: string
          gender?: string | null
          id?: string
          name: string
          school_id: string
          warden_name?: string | null
        }
        Update: {
          capacity?: number
          created_at?: string
          gender?: string | null
          id?: string
          name?: string
          school_id?: string
          warden_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hostels_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_items: {
        Row: {
          amount: number
          created_at: string
          description: string
          id: string
          invoice_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          description: string
          id?: string
          invoice_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string
          id?: string
          invoice_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          balance: number
          created_at: string
          currency: string
          due_on: string | null
          id: string
          invoice_number: string
          issued_on: string
          school_id: string
          status: string
          student_id: string
          term_id: string | null
          total: number
          updated_at: string
        }
        Insert: {
          balance?: number
          created_at?: string
          currency?: string
          due_on?: string | null
          id?: string
          invoice_number: string
          issued_on?: string
          school_id: string
          status?: string
          student_id: string
          term_id?: string | null
          total?: number
          updated_at?: string
        }
        Update: {
          balance?: number
          created_at?: string
          currency?: string
          due_on?: string | null
          id?: string
          invoice_number?: string
          issued_on?: string
          school_id?: string
          status?: string
          student_id?: string
          term_id?: string | null
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "terms"
            referencedColumns: ["id"]
          },
        ]
      }
      library_books: {
        Row: {
          author: string | null
          category: string | null
          copies_available: number
          copies_total: number
          created_at: string
          id: string
          isbn: string | null
          school_id: string
          title: string
        }
        Insert: {
          author?: string | null
          category?: string | null
          copies_available?: number
          copies_total?: number
          created_at?: string
          id?: string
          isbn?: string | null
          school_id: string
          title: string
        }
        Update: {
          author?: string | null
          category?: string | null
          copies_available?: number
          copies_total?: number
          created_at?: string
          id?: string
          isbn?: string | null
          school_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "library_books_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      library_loans: {
        Row: {
          book_id: string
          borrowed_on: string
          created_at: string
          due_on: string | null
          id: string
          returned_on: string | null
          school_id: string
          student_id: string
        }
        Insert: {
          book_id: string
          borrowed_on?: string
          created_at?: string
          due_on?: string | null
          id?: string
          returned_on?: string | null
          school_id: string
          student_id: string
        }
        Update: {
          book_id?: string
          borrowed_on?: string
          created_at?: string
          due_on?: string | null
          id?: string
          returned_on?: string | null
          school_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "library_loans_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "library_books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_loans_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_loans_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      marks: {
        Row: {
          assessment_id: string
          created_at: string
          entered_by: string | null
          id: string
          remark: string | null
          school_id: string
          score: number | null
          student_id: string
          updated_at: string
        }
        Insert: {
          assessment_id: string
          created_at?: string
          entered_by?: string | null
          id?: string
          remark?: string | null
          school_id: string
          score?: number | null
          student_id: string
          updated_at?: string
        }
        Update: {
          assessment_id?: string
          created_at?: string
          entered_by?: string | null
          id?: string
          remark?: string | null
          school_id?: string
          score?: number | null
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marks_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marks_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marks_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_records: {
        Row: {
          complaint: string | null
          created_at: string
          diagnosis: string | null
          id: string
          notes: string | null
          school_id: string
          student_id: string
          treatment: string | null
          visit_date: string
        }
        Insert: {
          complaint?: string | null
          created_at?: string
          diagnosis?: string | null
          id?: string
          notes?: string | null
          school_id: string
          student_id: string
          treatment?: string | null
          visit_date?: string
        }
        Update: {
          complaint?: string | null
          created_at?: string
          diagnosis?: string | null
          id?: string
          notes?: string | null
          school_id?: string
          student_id?: string
          treatment?: string | null
          visit_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "medical_records_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medical_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          recipient_id: string | null
          school_id: string
          sender_id: string | null
          subject: string | null
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id?: string | null
          school_id: string
          sender_id?: string | null
          subject?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id?: string | null
          school_id?: string
          sender_id?: string | null
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      news: {
        Row: {
          body: string | null
          cover_image_url: string | null
          created_at: string
          excerpt: string | null
          id: string
          published: boolean
          published_at: string | null
          school_id: string
          slug: string
          title: string
          updated_at: string
        }
        Insert: {
          body?: string | null
          cover_image_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          published?: boolean
          published_at?: string | null
          school_id: string
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string | null
          cover_image_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          published?: boolean
          published_at?: string | null
          school_id?: string
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      pages: {
        Row: {
          body: string | null
          id: string
          meta_description: string | null
          school_id: string
          slug: string
          title: string
          updated_at: string
        }
        Insert: {
          body?: string | null
          id?: string
          meta_description?: string | null
          school_id: string
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string | null
          id?: string
          meta_description?: string | null
          school_id?: string
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pages_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: string
          invoice_id: string | null
          method: string
          paid_on: string
          reference: string | null
          school_id: string
          student_id: string | null
        }
        Insert: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          invoice_id?: string | null
          method?: string
          paid_on?: string
          reference?: string | null
          school_id: string
          student_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          invoice_id?: string | null
          method?: string
          paid_on?: string
          reference?: string | null
          school_id?: string
          student_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_leads: {
        Row: {
          admin_notes: string | null
          city: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          kind: string
          message: string | null
          package: string | null
          phone: string | null
          position: string | null
          preferred_date: string | null
          preferred_time: string | null
          school_name: string | null
          status: string
          student_count: number | null
          updated_at: string
          whatsapp: string | null
        }
        Insert: {
          admin_notes?: string | null
          city?: string | null
          created_at?: string
          email: string
          full_name: string
          id?: string
          kind?: string
          message?: string | null
          package?: string | null
          phone?: string | null
          position?: string | null
          preferred_date?: string | null
          preferred_time?: string | null
          school_name?: string | null
          status?: string
          student_count?: number | null
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          admin_notes?: string | null
          city?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          kind?: string
          message?: string | null
          package?: string | null
          phone?: string | null
          position?: string | null
          preferred_date?: string | null
          preferred_time?: string | null
          school_name?: string | null
          status?: string
          student_count?: number | null
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          accent_color: string | null
          business_hours: string | null
          contact_email: string | null
          cta_primary_href: string | null
          cta_primary_label: string | null
          cta_secondary_href: string | null
          cta_secondary_label: string | null
          default_slides: Json
          facebook_url: string | null
          favicon_url: string | null
          font_body: string | null
          font_heading: string | null
          footer_text: string | null
          hero_subtitle: string | null
          hero_title: string | null
          id: string
          instagram_url: string | null
          linkedin_url: string | null
          logo_url: string | null
          meta_description: string | null
          meta_title: string | null
          office_address: string | null
          primary_color: string | null
          site_domain: string | null
          slides: Json
          support_phone: string | null
          tagline: string | null
          tiktok_url: string | null
          updated_at: string
          whatsapp_number: string | null
          youtube_url: string | null
        }
        Insert: {
          accent_color?: string | null
          business_hours?: string | null
          contact_email?: string | null
          cta_primary_href?: string | null
          cta_primary_label?: string | null
          cta_secondary_href?: string | null
          cta_secondary_label?: string | null
          default_slides?: Json
          facebook_url?: string | null
          favicon_url?: string | null
          font_body?: string | null
          font_heading?: string | null
          footer_text?: string | null
          hero_subtitle?: string | null
          hero_title?: string | null
          id?: string
          instagram_url?: string | null
          linkedin_url?: string | null
          logo_url?: string | null
          meta_description?: string | null
          meta_title?: string | null
          office_address?: string | null
          primary_color?: string | null
          site_domain?: string | null
          slides?: Json
          support_phone?: string | null
          tagline?: string | null
          tiktok_url?: string | null
          updated_at?: string
          whatsapp_number?: string | null
          youtube_url?: string | null
        }
        Update: {
          accent_color?: string | null
          business_hours?: string | null
          contact_email?: string | null
          cta_primary_href?: string | null
          cta_primary_label?: string | null
          cta_secondary_href?: string | null
          cta_secondary_label?: string | null
          default_slides?: Json
          facebook_url?: string | null
          favicon_url?: string | null
          font_body?: string | null
          font_heading?: string | null
          footer_text?: string | null
          hero_subtitle?: string | null
          hero_title?: string | null
          id?: string
          instagram_url?: string | null
          linkedin_url?: string | null
          logo_url?: string | null
          meta_description?: string | null
          meta_title?: string | null
          office_address?: string | null
          primary_color?: string | null
          site_domain?: string | null
          slides?: Json
          support_phone?: string | null
          tagline?: string | null
          tiktok_url?: string | null
          updated_at?: string
          whatsapp_number?: string | null
          youtube_url?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      school_domains: {
        Row: {
          created_at: string
          dns_txt_token: string
          domain: string
          force_https: boolean
          id: string
          is_primary: boolean
          kind: string
          notes: string | null
          redirect_to_primary: boolean
          school_id: string
          ssl_checked_at: string | null
          ssl_last_error: string | null
          ssl_status: string
          verified: boolean
          verified_at: string | null
        }
        Insert: {
          created_at?: string
          dns_txt_token?: string
          domain: string
          force_https?: boolean
          id?: string
          is_primary?: boolean
          kind?: string
          notes?: string | null
          redirect_to_primary?: boolean
          school_id: string
          ssl_checked_at?: string | null
          ssl_last_error?: string | null
          ssl_status?: string
          verified?: boolean
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          dns_txt_token?: string
          domain?: string
          force_https?: boolean
          id?: string
          is_primary?: boolean
          kind?: string
          notes?: string | null
          redirect_to_primary?: boolean
          school_id?: string
          ssl_checked_at?: string | null
          ssl_last_error?: string | null
          ssl_status?: string
          verified?: boolean
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "school_domains_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          about_image_url: string | null
          academic_calendar_url: string | null
          accent_color: string
          address: string | null
          admission_status: string
          admissions_image_url: string | null
          android_icon_url: string | null
          announcement_enabled: boolean
          announcement_link: string | null
          announcement_text: string | null
          apple_touch_icon_url: string | null
          button_font: string | null
          canonical_url: string | null
          city: string | null
          color_background: string | null
          color_danger: string | null
          color_success: string | null
          color_text: string | null
          color_warning: string | null
          contact_banner_url: string | null
          country: string | null
          created_at: string
          currency: string
          curriculum: Database["public"]["Enums"]["curriculum_type"] | null
          dark_mode_enabled: boolean
          deleted_at: string | null
          email: string | null
          email_footer_html: string | null
          email_header_html: string | null
          email_logo_url: string | null
          email_signature_html: string | null
          established_year: number | null
          events_banner_url: string | null
          facebook_url: string | null
          favicon_url: string | null
          font_body: string | null
          font_heading: string | null
          gallery_cover_url: string | null
          gallery_preview: string[] | null
          gps_lat: number | null
          gps_lng: number | null
          grades_offered: string[]
          header_logo_url: string | null
          headmaster_name: string | null
          hero_cta_primary_href: string
          hero_cta_primary_label: string
          hero_cta_secondary_href: string
          hero_cta_secondary_label: string
          hero_images: string[] | null
          hero_mode: string
          hero_video_url: string | null
          history: string | null
          id: string
          instagram_url: string | null
          language: string
          linkedin_url: string | null
          login_bg_url: string | null
          login_logo_url: string | null
          logo_dark_url: string | null
          logo_display_mode: string
          logo_footer_url: string | null
          logo_light_url: string | null
          logo_mobile_url: string | null
          logo_print_url: string | null
          logo_secondary_url: string | null
          logo_size: string
          logo_size_px: number | null
          logo_url: string | null
          maps_url: string | null
          meta_description: string | null
          meta_keywords: string | null
          meta_title: string | null
          mission: string | null
          modules_enabled: Json
          motto: string | null
          name: string
          news_banner_url: string | null
          og_image_url: string | null
          opening_hours: string | null
          ownership: string
          phone: string | null
          portal_logo_url: string | null
          postal_address: string | null
          primary_color: string
          principal_message: string | null
          principal_name: string | null
          principal_photo_url: string | null
          province: string | null
          pwa_icon_url: string | null
          registration_number: string | null
          school_type: Database["public"]["Enums"]["school_type"] | null
          secondary_color: string
          seo_keywords: string | null
          short_name: string | null
          slug: string
          stats: Json
          status: Database["public"]["Enums"]["school_status"]
          streams: string[]
          subdomain: string | null
          subscription_plan_id: string | null
          subscription_tier: Database["public"]["Enums"]["subscription_tier"]
          tagline: string | null
          terms_per_year: number
          tiktok_url: string | null
          timezone: string
          twitter_card_image_url: string | null
          twitter_url: string | null
          updated_at: string
          values_list: string[] | null
          vice_principal_name: string | null
          vision: string | null
          website: string | null
          whatsapp: string | null
          year_founded: number | null
          youtube_url: string | null
        }
        Insert: {
          about_image_url?: string | null
          academic_calendar_url?: string | null
          accent_color?: string
          address?: string | null
          admission_status?: string
          admissions_image_url?: string | null
          android_icon_url?: string | null
          announcement_enabled?: boolean
          announcement_link?: string | null
          announcement_text?: string | null
          apple_touch_icon_url?: string | null
          button_font?: string | null
          canonical_url?: string | null
          city?: string | null
          color_background?: string | null
          color_danger?: string | null
          color_success?: string | null
          color_text?: string | null
          color_warning?: string | null
          contact_banner_url?: string | null
          country?: string | null
          created_at?: string
          currency?: string
          curriculum?: Database["public"]["Enums"]["curriculum_type"] | null
          dark_mode_enabled?: boolean
          deleted_at?: string | null
          email?: string | null
          email_footer_html?: string | null
          email_header_html?: string | null
          email_logo_url?: string | null
          email_signature_html?: string | null
          established_year?: number | null
          events_banner_url?: string | null
          facebook_url?: string | null
          favicon_url?: string | null
          font_body?: string | null
          font_heading?: string | null
          gallery_cover_url?: string | null
          gallery_preview?: string[] | null
          gps_lat?: number | null
          gps_lng?: number | null
          grades_offered?: string[]
          header_logo_url?: string | null
          headmaster_name?: string | null
          hero_cta_primary_href?: string
          hero_cta_primary_label?: string
          hero_cta_secondary_href?: string
          hero_cta_secondary_label?: string
          hero_images?: string[] | null
          hero_mode?: string
          hero_video_url?: string | null
          history?: string | null
          id?: string
          instagram_url?: string | null
          language?: string
          linkedin_url?: string | null
          login_bg_url?: string | null
          login_logo_url?: string | null
          logo_dark_url?: string | null
          logo_display_mode?: string
          logo_footer_url?: string | null
          logo_light_url?: string | null
          logo_mobile_url?: string | null
          logo_print_url?: string | null
          logo_secondary_url?: string | null
          logo_size?: string
          logo_size_px?: number | null
          logo_url?: string | null
          maps_url?: string | null
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          mission?: string | null
          modules_enabled?: Json
          motto?: string | null
          name: string
          news_banner_url?: string | null
          og_image_url?: string | null
          opening_hours?: string | null
          ownership?: string
          phone?: string | null
          portal_logo_url?: string | null
          postal_address?: string | null
          primary_color?: string
          principal_message?: string | null
          principal_name?: string | null
          principal_photo_url?: string | null
          province?: string | null
          pwa_icon_url?: string | null
          registration_number?: string | null
          school_type?: Database["public"]["Enums"]["school_type"] | null
          secondary_color?: string
          seo_keywords?: string | null
          short_name?: string | null
          slug: string
          stats?: Json
          status?: Database["public"]["Enums"]["school_status"]
          streams?: string[]
          subdomain?: string | null
          subscription_plan_id?: string | null
          subscription_tier?: Database["public"]["Enums"]["subscription_tier"]
          tagline?: string | null
          terms_per_year?: number
          tiktok_url?: string | null
          timezone?: string
          twitter_card_image_url?: string | null
          twitter_url?: string | null
          updated_at?: string
          values_list?: string[] | null
          vice_principal_name?: string | null
          vision?: string | null
          website?: string | null
          whatsapp?: string | null
          year_founded?: number | null
          youtube_url?: string | null
        }
        Update: {
          about_image_url?: string | null
          academic_calendar_url?: string | null
          accent_color?: string
          address?: string | null
          admission_status?: string
          admissions_image_url?: string | null
          android_icon_url?: string | null
          announcement_enabled?: boolean
          announcement_link?: string | null
          announcement_text?: string | null
          apple_touch_icon_url?: string | null
          button_font?: string | null
          canonical_url?: string | null
          city?: string | null
          color_background?: string | null
          color_danger?: string | null
          color_success?: string | null
          color_text?: string | null
          color_warning?: string | null
          contact_banner_url?: string | null
          country?: string | null
          created_at?: string
          currency?: string
          curriculum?: Database["public"]["Enums"]["curriculum_type"] | null
          dark_mode_enabled?: boolean
          deleted_at?: string | null
          email?: string | null
          email_footer_html?: string | null
          email_header_html?: string | null
          email_logo_url?: string | null
          email_signature_html?: string | null
          established_year?: number | null
          events_banner_url?: string | null
          facebook_url?: string | null
          favicon_url?: string | null
          font_body?: string | null
          font_heading?: string | null
          gallery_cover_url?: string | null
          gallery_preview?: string[] | null
          gps_lat?: number | null
          gps_lng?: number | null
          grades_offered?: string[]
          header_logo_url?: string | null
          headmaster_name?: string | null
          hero_cta_primary_href?: string
          hero_cta_primary_label?: string
          hero_cta_secondary_href?: string
          hero_cta_secondary_label?: string
          hero_images?: string[] | null
          hero_mode?: string
          hero_video_url?: string | null
          history?: string | null
          id?: string
          instagram_url?: string | null
          language?: string
          linkedin_url?: string | null
          login_bg_url?: string | null
          login_logo_url?: string | null
          logo_dark_url?: string | null
          logo_display_mode?: string
          logo_footer_url?: string | null
          logo_light_url?: string | null
          logo_mobile_url?: string | null
          logo_print_url?: string | null
          logo_secondary_url?: string | null
          logo_size?: string
          logo_size_px?: number | null
          logo_url?: string | null
          maps_url?: string | null
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          mission?: string | null
          modules_enabled?: Json
          motto?: string | null
          name?: string
          news_banner_url?: string | null
          og_image_url?: string | null
          opening_hours?: string | null
          ownership?: string
          phone?: string | null
          portal_logo_url?: string | null
          postal_address?: string | null
          primary_color?: string
          principal_message?: string | null
          principal_name?: string | null
          principal_photo_url?: string | null
          province?: string | null
          pwa_icon_url?: string | null
          registration_number?: string | null
          school_type?: Database["public"]["Enums"]["school_type"] | null
          secondary_color?: string
          seo_keywords?: string | null
          short_name?: string | null
          slug?: string
          stats?: Json
          status?: Database["public"]["Enums"]["school_status"]
          streams?: string[]
          subdomain?: string | null
          subscription_plan_id?: string | null
          subscription_tier?: Database["public"]["Enums"]["subscription_tier"]
          tagline?: string | null
          terms_per_year?: number
          tiktok_url?: string | null
          timezone?: string
          twitter_card_image_url?: string | null
          twitter_url?: string | null
          updated_at?: string
          values_list?: string[] | null
          vice_principal_name?: string | null
          vision?: string | null
          website?: string | null
          whatsapp?: string | null
          year_founded?: number | null
          youtube_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "schools_subscription_plan_id_fkey"
            columns: ["subscription_plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          bio: string | null
          created_at: string
          department_id: string | null
          email: string | null
          employee_number: string | null
          id: string
          is_leadership: boolean | null
          name: string
          phone: string | null
          photo_url: string | null
          role_title: string | null
          school_id: string
          sort_order: number | null
          staff_type: string
          title: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          bio?: string | null
          created_at?: string
          department_id?: string | null
          email?: string | null
          employee_number?: string | null
          id?: string
          is_leadership?: boolean | null
          name: string
          phone?: string | null
          photo_url?: string | null
          role_title?: string | null
          school_id: string
          sort_order?: number | null
          staff_type?: string
          title?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          bio?: string | null
          created_at?: string
          department_id?: string | null
          email?: string | null
          employee_number?: string | null
          id?: string
          is_leadership?: boolean | null
          name?: string
          phone?: string | null
          photo_url?: string | null
          role_title?: string | null
          school_id?: string
          sort_order?: number | null
          staff_type?: string
          title?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          admission_number: string | null
          admitted_on: string | null
          class_id: string | null
          created_at: string
          date_of_birth: string | null
          email: string | null
          first_name: string
          gender: string | null
          id: string
          last_name: string
          phone: string | null
          photo_url: string | null
          school_id: string
          status: string
          student_number: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          admission_number?: string | null
          admitted_on?: string | null
          class_id?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          first_name: string
          gender?: string | null
          id?: string
          last_name: string
          phone?: string | null
          photo_url?: string | null
          school_id: string
          status?: string
          student_number: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admission_number?: string | null
          admitted_on?: string | null
          class_id?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          first_name?: string
          gender?: string | null
          id?: string
          last_name?: string
          phone?: string | null
          photo_url?: string | null
          school_id?: string
          status?: string
          student_number?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "students_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          code: string | null
          created_at: string
          department_id: string | null
          id: string
          name: string
          school_id: string
          updated_at: string
        }
        Insert: {
          code?: string | null
          created_at?: string
          department_id?: string | null
          id?: string
          name: string
          school_id: string
          updated_at?: string
        }
        Update: {
          code?: string | null
          created_at?: string
          department_id?: string | null
          id?: string
          name?: string
          school_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subjects_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subjects_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_plans: {
        Row: {
          created_at: string
          features: Json
          id: string
          max_pages: number | null
          max_staff: number | null
          max_storage_mb: number | null
          name: string
          price_monthly: number | null
          tier: Database["public"]["Enums"]["subscription_tier"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          features?: Json
          id?: string
          max_pages?: number | null
          max_staff?: number | null
          max_storage_mb?: number | null
          name: string
          price_monthly?: number | null
          tier: Database["public"]["Enums"]["subscription_tier"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          features?: Json
          id?: string
          max_pages?: number | null
          max_staff?: number | null
          max_storage_mb?: number | null
          name?: string
          price_monthly?: number | null
          tier?: Database["public"]["Enums"]["subscription_tier"]
          updated_at?: string
        }
        Relationships: []
      }
      teacher_assignments: {
        Row: {
          class_id: string
          created_at: string
          id: string
          school_id: string
          subject_id: string
          teacher_id: string
        }
        Insert: {
          class_id: string
          created_at?: string
          id?: string
          school_id: string
          subject_id: string
          teacher_id: string
        }
        Update: {
          class_id?: string
          created_at?: string
          id?: string
          school_id?: string
          subject_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_assignments_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_assignments_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_assignments_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      terms: {
        Row: {
          academic_year_id: string
          created_at: string
          end_date: string
          id: string
          is_current: boolean
          name: string
          school_id: string
          start_date: string
          updated_at: string
        }
        Insert: {
          academic_year_id: string
          created_at?: string
          end_date: string
          id?: string
          is_current?: boolean
          name: string
          school_id: string
          start_date: string
          updated_at?: string
        }
        Update: {
          academic_year_id?: string
          created_at?: string
          end_date?: string
          id?: string
          is_current?: boolean
          name?: string
          school_id?: string
          start_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "terms_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "terms_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      testimonials: {
        Row: {
          author: string
          created_at: string
          id: string
          photo_url: string | null
          quote: string
          role: string | null
          school_id: string
          sort_order: number | null
        }
        Insert: {
          author: string
          created_at?: string
          id?: string
          photo_url?: string | null
          quote: string
          role?: string | null
          school_id: string
          sort_order?: number | null
        }
        Update: {
          author?: string
          created_at?: string
          id?: string
          photo_url?: string | null
          quote?: string
          role?: string | null
          school_id?: string
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "testimonials_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      timetable_slots: {
        Row: {
          class_id: string
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          room: string | null
          school_id: string
          start_time: string
          subject_id: string | null
          teacher_id: string | null
        }
        Insert: {
          class_id: string
          created_at?: string
          day_of_week: number
          end_time: string
          id?: string
          room?: string | null
          school_id: string
          start_time: string
          subject_id?: string | null
          teacher_id?: string | null
        }
        Update: {
          class_id?: string
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          room?: string | null
          school_id?: string
          start_time?: string
          subject_id?: string | null
          teacher_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "timetable_slots_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timetable_slots_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timetable_slots_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      transport_assignments: {
        Row: {
          created_at: string
          id: string
          route_id: string
          school_id: string
          stop_id: string | null
          student_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          route_id: string
          school_id: string
          stop_id?: string | null
          student_id: string
        }
        Update: {
          created_at?: string
          id?: string
          route_id?: string
          school_id?: string
          stop_id?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transport_assignments_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "transport_routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transport_assignments_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transport_assignments_stop_id_fkey"
            columns: ["stop_id"]
            isOneToOne: false
            referencedRelation: "transport_stops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transport_assignments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      transport_routes: {
        Row: {
          capacity: number
          created_at: string
          driver_name: string | null
          fee: number | null
          id: string
          name: string
          school_id: string
          vehicle_reg: string | null
        }
        Insert: {
          capacity?: number
          created_at?: string
          driver_name?: string | null
          fee?: number | null
          id?: string
          name: string
          school_id: string
          vehicle_reg?: string | null
        }
        Update: {
          capacity?: number
          created_at?: string
          driver_name?: string | null
          fee?: number | null
          id?: string
          name?: string
          school_id?: string
          vehicle_reg?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transport_routes_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      transport_stops: {
        Row: {
          created_at: string
          id: string
          name: string
          pickup_time: string | null
          route_id: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          pickup_time?: string | null
          route_id: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          pickup_time?: string | null
          route_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "transport_stops_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "transport_routes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          school_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          school_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          school_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_manage_school: {
        Args: { _school_id: string; _user_id: string }
        Returns: boolean
      }
      get_platform_settings_admin: {
        Args: never
        Returns: {
          accent_color: string | null
          business_hours: string | null
          contact_email: string | null
          cta_primary_href: string | null
          cta_primary_label: string | null
          cta_secondary_href: string | null
          cta_secondary_label: string | null
          default_slides: Json
          facebook_url: string | null
          favicon_url: string | null
          font_body: string | null
          font_heading: string | null
          footer_text: string | null
          hero_subtitle: string | null
          hero_title: string | null
          id: string
          instagram_url: string | null
          linkedin_url: string | null
          logo_url: string | null
          meta_description: string | null
          meta_title: string | null
          office_address: string | null
          primary_color: string | null
          site_domain: string | null
          slides: Json
          support_phone: string | null
          tagline: string | null
          tiktok_url: string | null
          updated_at: string
          whatsapp_number: string | null
          youtube_url: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "platform_settings"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      has_school_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _school_id: string
          _user_id: string
        }
        Returns: boolean
      }
      is_school_member: {
        Args: { _school_id: string; _user_id: string }
        Returns: boolean
      }
      is_school_staff: {
        Args: { _school_id: string; _user_id: string }
        Returns: boolean
      }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      resolve_domain_school: { Args: { _domain: string }; Returns: string }
      school_asset_path_ok: { Args: { _name: string }; Returns: boolean }
      school_asset_school_id: { Args: { _name: string }; Returns: string }
    }
    Enums: {
      app_role:
        | "super_admin"
        | "school_admin"
        | "school_editor"
        | "principal"
        | "deputy_principal"
        | "registrar"
        | "finance_officer"
        | "accounts_clerk"
        | "admissions_officer"
        | "teacher"
        | "class_teacher"
        | "head_of_department"
        | "librarian"
        | "sports_director"
        | "hostel_master"
        | "clinic_nurse"
        | "guidance_counsellor"
        | "parent"
        | "student"
        | "alumni"
      curriculum_type: "zimsec" | "cambridge" | "ib" | "other"
      school_status: "active" | "suspended" | "pending"
      school_type: "primary" | "secondary" | "college" | "combined" | "private"
      subscription_tier: "bronze" | "silver" | "gold" | "enterprise"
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
    Enums: {
      app_role: [
        "super_admin",
        "school_admin",
        "school_editor",
        "principal",
        "deputy_principal",
        "registrar",
        "finance_officer",
        "accounts_clerk",
        "admissions_officer",
        "teacher",
        "class_teacher",
        "head_of_department",
        "librarian",
        "sports_director",
        "hostel_master",
        "clinic_nurse",
        "guidance_counsellor",
        "parent",
        "student",
        "alumni",
      ],
      curriculum_type: ["zimsec", "cambridge", "ib", "other"],
      school_status: ["active", "suspended", "pending"],
      school_type: ["primary", "secondary", "college", "combined", "private"],
      subscription_tier: ["bronze", "silver", "gold", "enterprise"],
    },
  },
} as const
