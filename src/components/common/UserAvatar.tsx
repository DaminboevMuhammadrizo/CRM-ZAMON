import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn, initials } from '@/lib/utils'
import { getImageUrl } from '@/services/api'

interface UserAvatarProps {
  user: { fullName: string | null; email?: string; img?: string | null }
  className?: string
}

export function UserAvatar({ user, className }: UserAvatarProps) {
  return (
    <Avatar className={cn('shrink-0', className)}>
      {user.img && <AvatarImage src={getImageUrl(user.img)} alt="" className="object-cover" />}
      <AvatarFallback className="bg-primary text-sm font-medium text-primary-foreground">
        {initials(user.fullName || user.email || '?')}
      </AvatarFallback>
    </Avatar>
  )
}
