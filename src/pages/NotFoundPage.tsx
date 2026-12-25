import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { t } from '@/i18n'

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center gap-1 py-24 text-center">
      <h1 className="text-xl font-semibold">{t.notFound.title}</h1>
      <p className="text-sm text-muted-foreground">{t.notFound.text}</p>
      <Button asChild variant="outline" className="mt-4">
        <Link to="/dashboard">{t.notFound.back}</Link>
      </Button>
    </div>
  )
}
