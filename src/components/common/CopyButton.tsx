import { Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { t } from '@/i18n'

interface CopyButtonProps {
  text: string
  label?: string
  message?: string
}

export function CopyButton({ text, label = t.copy, message = t.copied }: CopyButtonProps) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(message)
    } catch {
      // Without https the browser has no clipboard, or the person refused.
      toast.error(t.copyFailed)
    }
  }
  return (
    <Button type="button" variant="outline" size="sm" onClick={copy}>
      <Copy className="h-4 w-4" /> {label}
    </Button>
  )
}
