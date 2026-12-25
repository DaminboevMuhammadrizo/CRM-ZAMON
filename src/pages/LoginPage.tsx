import * as React from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Building2, Eye, EyeOff, Languages } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { Field } from '@/components/common/FormDialog'
import { LanguageMenu } from '@/components/common/LanguageMenu'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { language, languages, t } from '@/i18n'
import { api, getErrorMessage } from '@/services/api'
import { useAuthStore } from '@/store/authStore'
import type { User } from '@/types'

const loginSchema = z.object({
  email: z.string().email(t.errors.email),
  password: z.string().min(1, t.errors.password),
})

type LoginForm = z.infer<typeof loginSchema>

export function LoginPage() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((state) => state.setAuth)
  const [showPassword, setShowPassword] = React.useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) })

  const onSubmit = async (form: LoginForm) => {
    try {
      const data = await api.post<{ user: User; accessToken: string }>('/auth/login', form)
      setAuth(data.user, data.accessToken)
      navigate('/dashboard')
    } catch (error) {
      toast.error(getErrorMessage(error, t.login.failed))
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-2.5 text-lg font-semibold">
          <Building2 className="h-6 w-6 text-primary" aria-hidden="true" />
          ProHome
          <LanguageMenu>
            <Button variant="ghost" size="sm" className="-mr-3 ml-auto" aria-label={`${t.nav.language}: ${languages[language]}`}>
              <Languages className="h-4 w-4" /> {languages[language]}
            </Button>
          </LanguageMenu>
        </div>
        <h1 className="mb-6 text-xl font-semibold tracking-tight">{t.login.title}</h1>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Field id="email" label={t.login.email} error={errors.email?.message}>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              autoFocus
              aria-invalid={!!errors.email}
              {...register('email')}
            />
          </Field>
          <Field id="password" label={t.login.password} error={errors.password?.message}>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className="pr-10"
                aria-invalid={!!errors.password}
                {...register('password')}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1 h-7 w-7 text-muted-foreground"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? t.login.hide : t.login.show}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </Field>
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? t.login.submitting : t.login.submit}
          </Button>
        </form>
      </div>
    </main>
  )
}
