'use client'

import { useEffect, useState } from 'react'
import Logo from '@/components/Logo'

type UserAvatarSize = 'sm' | 'md' | 'lg'

type UserAvatarProps = {
  avatarUrl: string | null
  userName: string
  size?: UserAvatarSize
  className?: string
}

const SIZE_CLASSES: Record<UserAvatarSize, { container: string; logo: string }> = {
  sm: { container: 'w-11 h-11', logo: 'w-6 h-6' },
  md: { container: 'w-14 h-14', logo: 'w-8 h-8' },
  lg: { container: 'w-22 h-22 sm:w-24 sm:h-24', logo: 'w-12 h-12 sm:w-14 sm:h-14' },
}

export default function UserAvatar({
  avatarUrl,
  userName,
  size = 'md',
  className = '',
}: UserAvatarProps) {
  const [imgError, setImgError] = useState(false)

  useEffect(() => {
    setImgError(false)
  }, [avatarUrl])

  const showPhoto = Boolean(avatarUrl) && !imgError
  const styles = SIZE_CLASSES[size]

  return (
    <div
      className={`relative rounded-full overflow-hidden border-2 border-accent/70 bg-background flex items-center justify-center shadow-neon shrink-0 ${styles.container} ${className}`}
    >
      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl as string}
          alt={`Foto de ${userName}`}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <Logo className={styles.logo} />
      )}
    </div>
  )
}