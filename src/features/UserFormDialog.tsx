import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Field, FormDialog, SelectField } from '@/components/common/FormDialog'
import { Input } from '@/components/ui/input'
import { useSaveUser } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { getErrorMessage } from '@/services/api'
import type { User, UserRole } from '@/types'

const MIN_PASSWORD = 6

const baseSchema = z.object({
  fullName: z.string().trim().min(1, t.errors.fullName),
  email: z.string().trim().email(t.errors.email),
  role: z.string(),
  password: z.string().min(MIN_PASSWORD, t.errors.passwordShort(MIN_PASSWORD)),
  // The server ignores an empty list, so access cannot be removed completely.
  permissions: z.array(z.string()).min(1, t.errors.permission),
})
// When editing, a blank password means "keep the current one".
const editSchema = baseSchema.extend({ password: baseSchema.shape.password.or(z.literal('')) })

type Values = z.infer<typeof baseSchema>

const permissionOptions = [
  { value: 'CRM', label: 'CRM' },
  { value: 'PROHOME', label: 'ProHome' },
]

function getPermissions(user?: User): string[] {
  if (!user) return ['CRM']
  return permissionOptions
    .map((option) => option.value)
    .filter((value) => user.permission?.[value as 'CRM' | 'PROHOME'])
}

interface UserFormDialogProps {
  user?: User
  roles: UserRole[]
  onClose: () => void
}

export function UserFormDialog({ user, roles, onClose }: UserFormDialogProps) {
  const save = useSaveUser()
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(user ? editSchema : baseSchema),
    defaultValues: {
      fullName: user?.fullName ?? '',
      email: user?.email ?? '',
      role: user?.role ?? roles[0],
      password: '',
      permissions: getPermissions(user),
    },
  })
  // The server has no way to set another admin's password.
  const canSetPassword = user?.role !== 'ADMIN'

  const onSubmit = handleSubmit(({ role, password, ...form }) => {
    save.mutate(
      { id: user?.id, role: role as UserRole, values: { ...form, ...(password ? { password } : {}) } },
      {
        onSuccess: () => {
          toast.success(user ? t.users.updated : t.users.created)
          onClose()
        },
        onError: (error) => toast.error(getErrorMessage(error)),
      }
    )
  })

  return (
    <FormDialog
      title={user ? t.users.edit : t.users.new}
      description={user ? t.roles[user.role] : t.users.loginHint}
      isPending={save.isPending}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <Field id="fullName" label={t.profile.fullName} error={errors.fullName?.message} wide>
        <Input id="fullName" aria-invalid={!!errors.fullName} {...register('fullName')} />
      </Field>
      <Field id="email" label={t.profile.email} error={errors.email?.message} wide>
        <Input id="email" type="email" autoComplete="off" aria-invalid={!!errors.email} {...register('email')} />
      </Field>
      {canSetPassword && (
        <Field
          id="password"
          label={user ? t.users.newPassword : t.users.password}
          error={errors.password?.message}
          hint={user ? t.users.keepPassword : t.errors.passwordShort(MIN_PASSWORD)}
          wide
        >
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            {...register('password')}
          />
        </Field>
      )}
      {!user && (
        <Field id="role" label={t.users.role} wide>
          <Controller
            control={control}
            name="role"
            render={({ field }) => (
              <SelectField
                id="role"
                value={field.value}
                onChange={field.onChange}
                options={roles.map((role) => ({ value: role, label: t.roles[role] }))}
              />
            )}
          />
        </Field>
      )}
      <fieldset className="sm:col-span-2">
        <legend className="mb-2 text-sm font-medium">{t.users.access}</legend>
        <div className="flex gap-6">
          {permissionOptions.map((option) => (
            <label key={option.value} className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" value={option.value} className="h-4 w-4 accent-primary" {...register('permissions')} />
              {option.label}
            </label>
          ))}
        </div>
        {errors.permissions && (
          <p className="mt-1.5 text-xs text-destructive" role="alert">
            {errors.permissions.message}
          </p>
        )}
      </fieldset>
    </FormDialog>
  )
}
