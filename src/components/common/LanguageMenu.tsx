import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { language, languages, setLanguage, type Language } from '@/i18n'

export function LanguageMenu({ children }: { children: ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent align="end" collisionPadding={8} className="w-44">
        {(Object.keys(languages) as Language[]).map((code) => (
          <DropdownMenuItem key={code} onSelect={() => setLanguage(code)} lang={code}>
            {languages[code]}
            {code === language && <Check className="ml-auto h-4 w-4" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
