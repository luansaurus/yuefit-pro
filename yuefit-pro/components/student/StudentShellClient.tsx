'use client';

import { useCallback, useState } from 'react';
import FloatingQuickBar from '@/components/navigation/FloatingQuickBar';

export default function StudentShellClient({
  children,
}: {
  children: React.ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleToggleMenu = useCallback(() => {
    setMenuOpen((prev) => !prev);
  }, []);

  const handleCloseMenu = useCallback(() => {
    setMenuOpen(false);
  }, []);

  return (
    <>
      {children}
      <FloatingQuickBar
        menuOpen={menuOpen}
        onToggleMenu={handleToggleMenu}
        onCloseMenu={handleCloseMenu}
      />
    </>
  );
}