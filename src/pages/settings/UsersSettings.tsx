import * as React from 'react'
import { Plus } from 'lucide-react'
import { DeleteDialog } from '@/components/common/DeleteDialog'
import { ResourceTable, type Column } from '@/components/common/ResourceTable'
import { Button } from '@/components/ui/button'
import { UserFormDialog } from '@/features/UserFormDialog'
import { useListState } from '@/hooks/useListState'
import { useDeleteUser, useUsers } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { manageableRoles } from '@/lib/roles'
import { formatDate } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import type { User } from '@/types'
import { SettingsSection } from './SettingsSection'

const columns: Column<User>[] = [
  {
    header: t.users.user,
    cell: (user) => (
      <>
        <p className="font-medium">{user.fullName || t.noName}</p>
        <p className="text-xs text-muted-foreground">{user.email}</p>
      </>
    ),
  },
  { header: t.users.role, cell: (user) => t.roles[user.role] },
  {
    header: t.users.access,
    cell: (user) =>
      [user.permission?.CRM && 'CRM', user.permission?.PROHOME && 'ProHome'].filter(Boolean).join(', ') || t.users.noAccess,
    className: 'hidden sm:table-cell text-muted-foreground',
  },
  {
    header: t.users.added,
    cell: (user) => formatDate(user.createdAt),
    className: 'hidden md:table-cell whitespace-nowrap text-muted-foreground',
  },
]

export function UsersSettings() {
  const list = useListState()
  const query = useUsers(list.params)
  const deleteUser = useDeleteUser()
  const currentUser = useAuthStore((state) => state.user)
  const roles = currentUser ? manageableRoles[currentUser.role] : []
  const [form, setForm] = React.useState<{ user?: User } | null>(null)
  const [deleting, setDeleting] = React.useState<{ item: User; name: string } | null>(null)

  return (
    <SettingsSection
      title={t.settings.users}
      description={t.users.text}
      action={
        <Button onClick={() => setForm({})}>
          <Plus className="h-4 w-4" /> {t.users.new}
        </Button>
      }
    >
      <ResourceTable
        columns={columns}
        query={query}
        list={list}
        filter={
          roles.length > 1
            ? {
                label: t.users.filterRole,
                allLabel: t.users.allRoles,
                options: roles.map((role) => ({ value: role, label: t.roles[role] })),
              }
            : undefined
        }
        onEdit={(user) => setForm({ user })}
        onDelete={(user) => setDeleting({ item: user, name: user.fullName || user.email })}
        canDelete={(user) => user.id !== currentUser?.id}
      />
      {form && <UserFormDialog user={form.user} roles={roles} onClose={() => setForm(null)} />}
      <DeleteDialog mutation={deleteUser} title={t.users.deleteTitle} target={deleting} onClose={() => setDeleting(null)} />
    </SettingsSection>
  )
}
