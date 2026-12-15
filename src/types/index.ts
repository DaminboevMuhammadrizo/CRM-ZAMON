export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: UserRole
  avatar?: string
  phone?: string
  createdAt: string
  updatedAt: string
}

export type UserRole = 'admin' | 'manager' | 'agent' | 'viewer'

export interface Lead {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  source: LeadSource
  status: LeadStatus
  assignedTo?: string
  projectId?: string
  budget?: number
  notes?: string
  createdAt: string
  updatedAt: string
}

export type LeadSource = 'website' | 'referral' | 'social_media' | 'advertising' | 'walk_in' | 'phone' | 'email' | 'other'
export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'proposal' | 'negotiation' | 'closed_won' | 'closed_lost'

export interface Project {
  id: string
  name: string
  description: string
  location: string
  priceFrom: number
  priceTo: number
  status: ProjectStatus
  type: ProjectType
  images: string[]
  amenities: string[]
  developer: string
  completionDate?: string
  createdAt: string
  updatedAt: string
}

export type ProjectStatus = 'planning' | 'construction' | 'ready' | 'sold_out'
export type ProjectType = 'apartment' | 'villa' | 'commercial' | 'land'

export interface Contract {
  id: string
  contractNumber: string
  leadId: string
  projectId: string
  unitId?: string
  price: number
  deposit: number
  paymentPlan: PaymentPlan[]
  status: ContractStatus
  signedAt?: string
  createdAt: string
  updatedAt: string
}

export type ContractStatus = 'draft' | 'pending_signature' | 'signed' | 'active' | 'completed' | 'cancelled'

export interface PaymentPlan {
  id: string
  contractId: string
  amount: number
  dueDate: string
  status: PaymentStatus
  paidAt?: string
  paymentMethod?: string
}

export type PaymentStatus = 'pending' | 'paid' | 'overdue' | 'partial'

export interface DashboardStats {
  totalLeads: number
  newLeads: number
  activeContracts: number
  totalRevenue: number
  conversionRate: number
  leadsByStatus: Record<LeadStatus, number>
  leadsBySource: Record<LeadSource, number>
  monthlyRevenue: { month: string; revenue: number }[]
  recentActivities: Activity[]
}

export interface Activity {
  id: string
  type: 'lead_created' | 'lead_updated' | 'contract_signed' | 'payment_received' | 'meeting_scheduled'
  title: string
  description: string
  userId: string
  userName: string
  createdAt: string
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export interface ApiError {
  message: string
  statusCode: number
  error: string
}