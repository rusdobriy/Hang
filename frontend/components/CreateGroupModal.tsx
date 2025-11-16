'use client'

import { useState } from 'react'

interface CreateGroupModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (groupName: string, emails: string[]) => Promise<void>
}

export default function CreateGroupModal({ isOpen, onClose, onSubmit }: CreateGroupModalProps) {
  const [step, setStep] = useState<'name' | 'emails'>('name')
  const [groupName, setGroupName] = useState('')
  const [emailInput, setEmailInput] = useState('')
  const [emails, setEmails] = useState<string[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!groupName.trim()) {
      setError('Group name is required')
      return
    }

    setError('')
    setStep('emails')
  }

  const handleAddEmail = () => {
    const email = emailInput.trim().toLowerCase()
    
    if (!email) {
      setError('Email is required')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setError('Invalid email format')
      return
    }

    if (emails.includes(email)) {
      setError('Email already added')
      return
    }

    setEmails([...emails, email])
    setEmailInput('')
    setError('')
  }

  const handleRemoveEmail = (email: string) => {
    setEmails(emails.filter(e => e !== email))
  }

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await onSubmit(groupName, emails)
      resetForm()
    } catch (err: any) {
      setError(err.message || 'Failed to create group')
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setStep('name')
    setGroupName('')
    setEmailInput('')
    setEmails([])
    setError('')
    onClose()
  }

  const handleClose = () => {
    resetForm()
  }

  const handleBack = () => {
    setStep('name')
    setError('')
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl max-w-md w-full">
        <div className="p-6">
          {step === 'name' ? (
            <>
              <h2 className="text-2xl font-bold font-montserrat mb-4 text-gray-900">Create New Group</h2>
              
              <form onSubmit={handleNameSubmit}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Group Name
                  </label>
                  <input
                    type="text"
                    value={groupName}
                    onChange={(e) => {
                      setGroupName(e.target.value)
                      setError('')
                    }}
                    placeholder="e.g., Weekend Crew"
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black bg-white text-gray-900 placeholder-gray-400"
                    autoFocus
                  />
                  {error && (
                    <p className="text-red-600 text-sm mt-2 font-medium">{error}</p>
                  )}
                </div>

                <div className="flex gap-3 justify-end pt-4">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-4 py-2 border-2 border-gray-300 rounded-lg hover:bg-gray-50 font-medium text-gray-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-900 font-medium transition-colors"
                  >
                    Next
                  </button>
                </div>
              </form>
            </>
          ) : (
            <>
              <h2 className="text-2xl font-bold font-montserrat mb-2 text-gray-900">Add Members</h2>
              <p className="text-sm text-gray-600 mb-4">Add members to <span className="font-semibold">{groupName}</span></p>
              
              <form onSubmit={handleFinish}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Email Address
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => {
                        setEmailInput(e.target.value)
                        setError('')
                      }}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          handleAddEmail()
                        }
                      }}
                      placeholder="user@example.com"
                      className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black bg-white text-gray-900 placeholder-gray-400"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      onClick={handleAddEmail}
                      disabled={loading}
                      className="px-4 py-3 bg-black text-white rounded-lg hover:bg-gray-900 font-medium transition-colors disabled:opacity-50"
                    >
                      Add
                    </button>
                  </div>
                  {error && (
                    <p className="text-red-600 text-sm mt-2 font-medium">{error}</p>
                  )}
                </div>

                {emails.length > 0 && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Added Members ({emails.length})
                    </label>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {emails.map((email) => (
                        <div key={email} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                          <span className="text-sm text-gray-700">{email}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveEmail(email)}
                            disabled={loading}
                            className="text-red-600 hover:text-red-700 font-medium disabled:opacity-50"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-3 justify-end pt-4">
                  <button
                    type="button"
                    onClick={handleBack}
                    disabled={loading}
                    className="px-4 py-2 border-2 border-gray-300 rounded-lg hover:bg-gray-50 font-medium text-gray-700 transition-colors disabled:opacity-50"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={loading}
                    className="px-4 py-2 border-2 border-gray-300 rounded-lg hover:bg-gray-50 font-medium text-gray-700 transition-colors disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-900 font-medium transition-colors disabled:opacity-50"
                  >
                    {loading ? 'Creating...' : 'Create'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
