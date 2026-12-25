export type UserRole = 'SUPERADMIN' | 'ADMIN' | 'ROP' | 'BUXGALTER' | 'SALESMANAGER'

export interface User {
  id: number
  email: string
  fullName: string | null
  companyId: number
  role: UserRole
  img?: string | null
  permission?: { CRM: boolean; PROHOME: boolean } | null
  createdAt: string
  updatedAt?: string
}

export interface Project {
  id: number
  name: string
  address: string
  companyId: number
  createdAt: string
  _count?: { blocs: number }
}

export interface LeadStatus {
  id: number
  name: string
  color: string | null
  type: 'NEW' | 'PENDING' | 'SUCCESS' | 'CANCELED' | null
  leadCount?: number
  leadBudjet?: number
}

export interface LeadSource {
  id: number
  name: string
  isActive: boolean
  projectId: number
}

export interface Lead {
  id: number
  firstName: string
  lastName: string | null
  phone: string
  adress: string | null
  budjet: number
  statusId: number | null
  leadSourceId: number | null
  status: LeadStatus | null
  leadSource: LeadSource | null
  assignedUser: { id: number; fullName: string | null } | null
  createdAt: string
}

export interface Note {
  id: number
  text: string
  audio: string | null
  ownerId: number | null
  createdAt: string
}

export type TaskStatus = 'STARTED' | 'FINISHED' | 'CANCELED'

export interface Task {
  id: number
  description: string | null
  result: string | null
  taskDate: string
  status: TaskStatus
  updatedAt?: string
  /** Only in the project-wide list, not inside a lead. */
  leads?: { id: number; firstName: string; lastName: string | null }
}

/** Everything the lead page shows; the server sends it in one response. */
export interface LeadDetail extends Lead {
  projectId: number
  extraPhone: string | null
  birthDate: string | null
  moodId: number | null
  /** Anything else known about the lead, by name. Forms and spreadsheets fill it too, so values can be of any type. */
  otherDetails: Record<string, unknown> | null
  tag: { id: number; name: string }[]
  description: Note[]
  tasks: Task[]
  saleContracts: { id: number; contractNumber: string; contractDate: string; totalPrice: number; contractFile: string | null }[]
}

/** A card on the pipeline board. The board endpoint sends fewer fields than the search does. */
export interface LeadCardData {
  id: number
  firstName: string
  lastName: string | null
  phone: string
  /** Days until the next open task, negative when overdue, null when there is none. */
  taskRemainingDays?: number | null
  /** Text of the latest note. */
  comment?: string | null
  /** Day of that note, counted from today: -3 is three days ago. */
  commentDate?: number | null
  budjet?: number
  createdAt?: string
  leadSource?: LeadSource | null
  assignedUser?: Lead['assignedUser']
}

export interface BoardStage {
  status: LeadStatus
  total: number
  leads: LeadCardData[]
}

export interface LeadMood {
  id: number
  name: string
  color: string
}

export type Period = 'today' | 'week' | 'month'

export interface LeadStatistics {
  statsInPeriod: {
    leadsCount: number
    byStatus: { new: number; pending: number; success: number; canceled: number }
    percentages: { success: number }
  }
  summary: { daily: number; weekly: number; monthly: number; total: number }
  tasksInPeriod: { total: number; completed: number; overdue: number; pending: number }
}

export interface Cashflow {
  todayAmount: number
  last7DaysAmount: number
  last30DaysAmount: number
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

export interface EmployeeStatistics {
  userId: number
  name: string
  leadCount: number
  leadPercent: number
  leadBudget: number
  finishedTasks: number
}

export interface TaskStatistics {
  total: number
  finished: number
  finishedPercent: number
  started: number
  expired: number
}

export interface FacebookPage {
  id: number
  name: string
  formCount: number
  subscribed: boolean
}

export interface FacebookAccount {
  id: number
  externalId: string
  externalName: string | null
  isActive: boolean
  pages: FacebookPage[]
}

export interface FacebookForm {
  id: number
  externalFormId: string
  name: string | null
  active: boolean
  projectId: number | null
  fieldMapping: Record<string, string> | null
  facebookQuestions: { key: string; label?: string }[]
}

export interface SheetConfig {
  id: number
  projectId: number
  sheetId: string
  sheetName: string
  isActive: boolean
}

export type DistributionStrategy = 'ROUND_ROBIN' | 'KPI_BASED'

export interface DistributionConfig {
  id: number
  isActive: boolean
  strategy: DistributionStrategy
  intervalLeads: number
  maxNewLeads: number
  participants: { userId: number; weight: number; isActive: boolean }[]
}

export interface Product {
  id: number
  companyId: number
  name: string
  desc: string | null
  price: number | null
  img: string[]
}

export interface SmsTemplate {
  id: number
  companyId: number
  name: string
  content: string
  status: boolean
  /** 0 in review, 1 approved, 2 rejected, -1 unknown to the SMS operator. */
  eskizStatus: number | null
}

export interface SmsLog {
  id: number
  phone: string
  content: string
  status: string
  createdAt: string
  firstName: string | null
  lastName: string | null
  templateName: string | null
}

export type ManagerSort = 'score' | 'success' | 'conversion' | 'contacts' | 'tasks'

export interface ManagerStatistics {
  rank: number
  userId: number
  fullName: string | null
  img: string | null
  /** 0–100, weighed by the server. */
  score: number
  leads: { total: number; new: number; inProgress: number; success: number; canceled: number; conversion: number }
  contacts: { uniqueLeads: number; avgPerDay: number }
  tasks: {
    planned: number
    done: number
    /** Due in the period and still not done. */
    missed: number
    pending: number
    canceled: number
    completionRate: number
    /** Finished in the period, whenever they were due. */
    finished: number
    avgFinishedPerDay: number
    openNow: number
    overdueNow: number
  }
  activity: {
    level: 'ACTIVE' | 'AVERAGE' | 'PASSIVE'
    activeDays: number
    totalDays: number
    activePercent: number
    lastActivityAt: string | null
  }
}

export interface ManagerDetail {
  /** `from` is null for all time. */
  period: { from: string | null; to: string }
  totalManagers: number
  /** Only the days with any work. */
  data: ManagerStatistics & { daily: { date: string; contacts: number; tasksFinished: number; tasksCreated: number }[] }
}
