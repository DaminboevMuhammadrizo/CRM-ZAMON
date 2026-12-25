import type { UserRole } from '@/types'

/** Every role has its own endpoints. */
const roleConfig: Record<
  UserRole,
  { list: string; create: string; update: string; remove: string } | { list: null }
> = {
  SUPERADMIN: { list: null },
  ADMIN: {
    list: '/user/all/admin',
    create: '/user/admin',
    update: '/user/update-admin',
    remove: '/user/remove-admin',
  },
  ROP: {
    list: '/user/all/rop',
    create: '/user/rop',
    update: '/user/update-rop',
    remove: '/user/remove-rop',
  },
  BUXGALTER: {
    list: '/user/all/buxgalter',
    create: '/user/buxgalter',
    update: '/user/update-buxgalter',
    remove: '/user/remove-buxgalter',
  },
  SALESMANAGER: {
    list: '/user/all/sales-manager',
    create: '/user/sales-manager',
    update: '/user/update-sales-manager',
    // Spelled this way on the server.
    remove: '/user/remove-sales-maneger',
  },
}

/** Which roles the server lets each role manage. */
export const manageableRoles: Record<UserRole, UserRole[]> = {
  SUPERADMIN: ['SALESMANAGER', 'ROP', 'BUXGALTER', 'ADMIN'],
  ADMIN: ['SALESMANAGER', 'ROP', 'BUXGALTER'],
  ROP: ['SALESMANAGER'],
  BUXGALTER: ['SALESMANAGER'],
  SALESMANAGER: [],
}

export function getRoleEndpoints(role: UserRole) {
  const config = roleConfig[role]
  if (config.list === null) throw new Error(`${role} accounts cannot be managed here`)
  return config
}

/** Integrations change where leads come from and who gets them, so sales managers cannot open them. */
export const canManageIntegrations = (role?: UserRole) => role !== undefined && role !== 'SALESMANAGER'
export const canEditProducts = (role?: UserRole) => role === 'ROP' || role === 'BUXGALTER'
export const canEditSmsTemplates = (role?: UserRole) => role === 'SUPERADMIN' || role === 'ADMIN' || role === 'ROP'
export const canSeeManagerRating = (role?: UserRole) => role === 'SUPERADMIN' || role === 'ADMIN' || role === 'ROP'
