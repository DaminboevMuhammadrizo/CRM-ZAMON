import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Camera, LogOut } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { Field } from '@/components/common/FormDialog'
import { Panel } from '@/components/common/Panel'
import { UserAvatar } from '@/components/common/UserAvatar'
import { Page } from '@/components/layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useChangePassword, useProfile, useUpdateProfile } from '@/hooks/useProfile'
import { t } from '@/i18n'
import { formatDate } from '@/lib/utils'
import { isUploadableImage } from '@/lib/validation'
import { getErrorMessage } from '@/services/api'
import { useAuthStore } from '@/store/authStore'
import type { User } from '@/types'

const MIN_PASSWORD = 6

export function ProfilePage() {
  const profile = useProfile()
  const saved = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  // The details from signing in are enough to start with.
  const user = profile.data ?? saved
  if (!user) return null

  const signOut = () => {
    logout()
    queryClient.clear()
    navigate('/login', { replace: true })
  }

  return (
    <Page
      title={t.profile.title}
      actions={
        <Button variant="outline" onClick={signOut}>
          <LogOut className="h-4 w-4" /> {t.profile.signOut}
        </Button>
      }
    >
      <Summary user={user} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title={t.profile.details} query={profile}>
          {/* A new version from the server starts the form afresh. */}
          <DetailsForm key={user.updatedAt} user={user} />
        </Panel>
        <Panel title={t.profile.password}>
          <PasswordForm email={user.email} />
        </Panel>
      </div>
    </Page>
  )
}

function Summary({ user }: { user: User }) {
  const update = useUpdateProfile()
  const access = [user.permission?.CRM && 'CRM', user.permission?.PROHOME && 'ProHome'].filter(Boolean).join(', ')
  const facts = [
    [t.profile.role, t.roles[user.role]],
    [t.profile.access, access || t.users.noAccess],
    [t.profile.id, user.id],
    [t.profile.joined, user.createdAt ? formatDate(user.createdAt) : '—'],
    [t.profile.updated, user.updatedAt ? formatDate(user.updatedAt) : '—'],
  ]

  const changePhoto = (file?: File) => {
    if (!file) return
    if (!isUploadableImage(file)) {
      toast.error(t.profile.photoRule)
      return
    }
    update.mutate(
      { img: file },
      { onSuccess: () => toast.success(t.profile.saved), onError: (error) => toast.error(getErrorMessage(error)) }
    )
  }

  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <div className="h-24 bg-linear-to-r from-[hsl(var(--sidebar))] to-[color-mix(in_oklab,var(--color-primary),black_42%)]" />
      <div className="px-6 pb-6">
        <div className="-mt-12 flex flex-wrap items-end gap-x-5 gap-y-3">
          <label
            title={t.profile.photoRule}
            className="relative cursor-pointer rounded-full has-focus-visible:ring-2 has-focus-visible:ring-ring"
          >
            <UserAvatar user={user} className="h-24 w-24 border-4 border-popover bg-popover text-2xl [&>span]:text-2xl" />
            <span className="absolute right-0 bottom-0 rounded-full border bg-popover p-2 shadow-sm">
              <Camera className="h-4 w-4" aria-hidden="true" />
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png"
              aria-label={t.profile.photo}
              disabled={update.isPending}
              className="sr-only"
              onChange={({ target }) => {
                changePhoto(target.files?.[0])
                target.value = ''
              }}
            />
          </label>
          <div className="min-w-0">
            <h2 className="text-xl font-semibold break-words">{user.fullName || t.noName}</h2>
            <p className="text-sm break-words text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="mt-0.5 font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

const detailsSchema = z.object({
  fullName: z.string().trim().min(1, t.errors.fullName),
  email: z.string().trim().email(t.errors.email),
})

function DetailsForm({ user }: { user: User }) {
  const update = useUpdateProfile()
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm({ resolver: zodResolver(detailsSchema), defaultValues: { fullName: user.fullName ?? '', email: user.email } })

  const onSubmit = handleSubmit(({ fullName, email }) =>
    update.mutate(
      { fullName, email: email === user.email ? undefined : email },
      { onSuccess: () => toast.success(t.profile.saved), onError: (error) => toast.error(getErrorMessage(error)) }
    )
  )

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Field id="fullName" label={t.profile.fullName} error={errors.fullName?.message}>
        <Input id="fullName" autoComplete="name" aria-invalid={!!errors.fullName} {...register('fullName')} />
      </Field>
      <Field id="email" label={t.profile.email} error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register('email')} />
      </Field>
      <Button type="submit" disabled={!isDirty || update.isPending}>
        {update.isPending ? t.saving : t.save}
      </Button>
    </form>
  )
}

const passwordSchema = z
  .object({
    oldPassword: z.string().min(1, t.errors.password),
    newPassword: z.string().min(MIN_PASSWORD, t.errors.passwordShort(MIN_PASSWORD)),
    repeat: z.string(),
  })
  .refine((values) => values.newPassword !== values.oldPassword, { path: ['newPassword'], message: t.profile.samePassword })
  .refine((values) => values.newPassword === values.repeat, { path: ['repeat'], message: t.profile.mismatch })

function PasswordForm({ email }: { email: string }) {
  const change = useChangePassword()
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(passwordSchema), defaultValues: { oldPassword: '', newPassword: '', repeat: '' } })

  const onSubmit = handleSubmit(({ oldPassword, newPassword }) =>
    change.mutate(
      { email, oldPassword, newPassword },
      {
        onSuccess: () => {
          toast.success(t.profile.passwordSaved)
          reset()
        },
        onError: (error) => {
          // The server answers "not found" when the email and the current password do not match.
          if (isAxiosError(error) && error.response?.status === 404) setError('oldPassword', { message: t.profile.wrongPassword })
          else toast.error(getErrorMessage(error))
        },
      }
    )
  )

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {/* Tells password managers whose password this is. */}
      <input type="email" autoComplete="username" value={email} readOnly hidden />
      <Field id="oldPassword" label={t.profile.oldPassword} error={errors.oldPassword?.message}>
        <Input
          id="oldPassword"
          type="password"
          autoComplete="current-password"
          aria-invalid={!!errors.oldPassword}
          {...register('oldPassword')}
        />
      </Field>
      <Field id="newPassword" label={t.profile.newPassword} error={errors.newPassword?.message}>
        <Input
          id="newPassword"
          type="password"
          autoComplete="new-password"
          aria-invalid={!!errors.newPassword}
          {...register('newPassword')}
        />
      </Field>
      <Field id="repeat" label={t.profile.repeatPassword} error={errors.repeat?.message}>
        <Input id="repeat" type="password" autoComplete="new-password" aria-invalid={!!errors.repeat} {...register('repeat')} />
      </Field>
      <Button type="submit" disabled={change.isPending}>
        {change.isPending ? t.saving : t.profile.password}
      </Button>
    </form>
  )
}
