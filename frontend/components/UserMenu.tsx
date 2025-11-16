'use client'

import { useState, useRef, useEffect } from 'react'

interface UserMenuProps {
  userName?: string
  userEmail?: string
  userPicture?: string
  onLogout: () => void
}

export default function UserMenu({ userName = 'User', userEmail, userPicture, onLogout }: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = async () => {
    try {
      await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000'}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include'
      })
      onLogout()
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 rounded-lg transition-colors"
        style={{ color: '#f0ebd8' }}
      >
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm overflow-hidden"
          style={{
            backgroundImage: userPicture ? `url('${userPicture}')` : 'none',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundColor: '#f0ebd8',
            color: '#0d1321',
          }}
        >
          {!userPicture && userName.charAt(0).toUpperCase()}
        </div>
        <span className="font-medium hidden sm:inline">{userName}</span>
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg z-50">
          {/* User Info */}
          <div className="px-4 py-3 border-b border-gray-200">
            <p className="font-medium text-gray-900">{userName}</p>
            {userEmail && (
              <p className="text-sm text-gray-500 truncate">{userEmail}</p>
            )}
          </div>

          {/* Menu Items */}
          <div className="py-2">
            <a
              href="/dashboard"
              className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              Dashboard
            </a>
            <a
              href="#"
              className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              Invite Friends
            </a>
          </div>

          {/* Logout */}
          <div className="border-t border-gray-200 py-2">
            <button
              onClick={handleLogout}
              className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 font-medium"
            >
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
