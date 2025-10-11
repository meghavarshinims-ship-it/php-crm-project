import React from 'react'

interface DrawerProps {
  open: boolean
  onClose: () => void
  children: React.ReactNode
}

export function Drawer({ open, onClose, children }: DrawerProps) {
  return (
    <div
      className={`fixed inset-0 z-[9999] flex justify-end pointer-events-${open ? 'auto' : 'none'}`}
    >
      {/* Overlay */}
      <div
        className={`fixed inset-0 z-[9998] bg-black/50 transition-opacity ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
      ></div>

      {/* Drawer panel */}
      <div
        className={`z-[9999] flex h-full w-full transform flex-col bg-white p-6 shadow-lg transition-transform duration-300 sm:w-[50%] md:w-[600px] lg:w-[550px] ${open ? 'translate-x-0' : 'translate-x-full'} `}
      >
        {children}
      </div>
    </div>
  )
}
