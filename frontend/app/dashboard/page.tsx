'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import CalendarView from '../../components/CalendarView'
import GroupSelector from '../../components/GroupSelector'
import CreateGroupModal from '../../components/CreateGroupModal'
import UserMenu from '../../components/UserMenu'
import { format, addDays, startOfWeek } from 'date-fns'

interface Group {
  _id: string;
  id?: string;
  name: string;
  members: Array<{
    _id?: string;
    id: string;
    name: string;
    picture?: string;
  }>;
}

interface FreeSlot {
  start: string;
  end: string;
  duration: number;
}

export default function Dashboard() {
  const router = useRouter()
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null)
  const [groups, setGroups] = useState<Group[]>([])
  const [freeSlots, setFreeSlots] = useState<FreeSlot[]>([])
  const [loading, setLoading] = useState(false)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [userName, setUserName] = useState('User')
  const [userEmail, setUserEmail] = useState('')
  const [userPicture, setUserPicture] = useState('')
  const [calendarEvents, setCalendarEvents] = useState<any[]>([])

  // Fetch user data
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000'
        const response = await fetch(`${backendUrl}/api/auth/user`, {
          credentials: 'include'
        })
        if (response.ok) {
          const data = await response.json()
          setUserName(data.name || data.email?.split('@')[0] || 'User')
          setUserEmail(data.email || '')
          setUserPicture(data.picture || '')
        }
      } catch (error) {
        console.error('Failed to fetch user data:', error)
      }
    }

    fetchUserData()
  }, [])

  // Fetch groups from API
  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000'
        const response = await fetch(`${backendUrl}/api/groups`, {
          credentials: 'include'
        })
        if (response.ok) {
          const data = await response.json()
          setGroups(data)
          if (data.length > 0) {
            setSelectedGroup(data[0]._id)
          }
        }
      } catch (error) {
        console.error('Failed to fetch groups:', error)
      }
    }

    fetchGroups()
  }, [])

  useEffect(() => {
    if (selectedGroup) {
      fetchGroupAvailability(selectedGroup)
    }
  }, [selectedGroup])

  const fetchGroupAvailability = async (groupId: string) => {
    setLoading(true)
    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000'
      const response = await fetch(`${backendUrl}/api/calendar/group/${groupId}/availability`, {
        credentials: 'include'
      })
      
      if (response.ok) {
        const data = await response.json()
        setFreeSlots(data.freeSlots || [])
        setCalendarEvents(data.events || [])
      }
    } catch (error) {
      console.error('Failed to fetch group availability:', error)
    } finally {
      setLoading(false)
    }
  }

  const selectedGroupData = groups.find(g => g._id === selectedGroup)

  const handleCreateGroup = async (groupName: string, emails: string[]) => {
    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000'
      
      // Create the group
      const groupRes = await fetch(`${backendUrl}/api/groups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name: groupName, description: '' })
      })
      
      if (!groupRes.ok) {
        throw new Error('Failed to create group')
      }

      const newGroup = await groupRes.json()

      // Add members by email
      for (const email of emails) {
        const inviteRes = await fetch(`${backendUrl}/api/groups/${newGroup._id}/invite`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ email })
        })
        
        if (!inviteRes.ok) {
          console.error(`Failed to add ${email} to group`)
        }
      }

      // Fetch updated groups
      const groupsRes = await fetch(`${backendUrl}/api/groups`, {
        credentials: 'include'
      })
      
      if (groupsRes.ok) {
        const updatedGroups = await groupsRes.json()
        setGroups(updatedGroups)
        setSelectedGroup(newGroup._id)
      }
      
      setIsCreateModalOpen(false)
    } catch (error) {
      console.error('Failed to create group:', error)
      throw error
    }
  }

  const handleDeleteGroup = async (groupId: string) => {
    if (!window.confirm('Are you sure you want to delete this group? You will be removed from it.')) {
      return
    }

    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000'
      const response = await fetch(`${backendUrl}/api/groups/${groupId}`, {
        method: 'DELETE',
        credentials: 'include'
      })

      if (!response.ok) {
        throw new Error('Failed to delete group')
      }

      // Fetch updated groups
      const groupsRes = await fetch(`${backendUrl}/api/groups`, {
        credentials: 'include'
      })
      
      if (groupsRes.ok) {
        const updatedGroups = await groupsRes.json()
        setGroups(updatedGroups)
        if (updatedGroups.length > 0) {
          setSelectedGroup(updatedGroups[0]._id)
        } else {
          setSelectedGroup(null)
        }
      }
    } catch (error) {
      console.error('Failed to delete group:', error)
      alert('Failed to delete group')
    }
  }

  const handleLogout = () => {
    router.push('/')
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f0ebd8' }}>
      {/* Header */}
      <div style={{ backgroundColor: '#0d1321' }} className="text-white">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold font-montserrat">hang</h1>
            <UserMenu userName={userName} userEmail={userEmail} userPicture={userPicture} onLogout={handleLogout} />
          </div>
        </div>
      </div>

      <CreateGroupModal 
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateGroup}
      />

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Main Content Grid - Calendar top, Groups right */}
        <div className="flex gap-6 mb-8">
          {/* Calendar Section */}
          <div className="flex-1">
            {selectedGroupData ? (
              <div>
                <CalendarView
                  group={selectedGroupData}
                  freeSlots={freeSlots}
                  events={calendarEvents}
                  loading={loading}
                />
              </div>
            ) : (
              <div className="bg-gray-50 rounded-lg p-8 text-center">
                <p className="text-gray-500">Select a group to view calendar</p>
              </div>
            )}
          </div>

          {/* Groups Sidebar */}
          <div className="w-64">
            <div style={{ backgroundColor: '#f0ebd8' }}>
              <h2 className="text-lg font-bold text-black font-montserrat mb-4" style={{ color: '#0d1321' }}>Your Groups</h2>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                style={{ backgroundColor: '#1d2d44' }}
                className="w-full text-white px-4 py-2 rounded-lg hover:bg-gray-800 font-medium mb-4"
              >
                + Create
              </button>
              <div className="space-y-2">
                {groups.map((group) => (
                  <div key={group._id} className="relative">
                    <button
                      onClick={() => setSelectedGroup(group._id)}
                      style={{
                        borderColor: selectedGroup === group._id ? '#0d1321' : '#3e5c76'
                      }}
                      className="w-full text-left flex flex-col items-start p-3 rounded-lg border-2 transition-all"
                    >
                      <div className="font-semibold" style={{ color: '#0d1321' }}>{group.name}</div>
                      <div className="text-xs mt-1" style={{ color: '#3e5c76' }}>{group.members.length} members</div>
                      <div className="flex -space-x-1 mt-2">
                        {group.members.slice(0, 3).map((member) => (
                          <div
                            key={member._id || member.id}
                            className="w-5 h-5 rounded-full border border-white flex-shrink-0 overflow-hidden"
                            title={member.name}
                            style={{
                              backgroundImage: member.picture ? `url('${member.picture}')` : 'none',
                              backgroundSize: 'cover',
                              backgroundPosition: 'center',
                              backgroundColor: '#3e5c76',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '10px',
                              fontWeight: 'bold',
                              color: 'white',
                            }}
                          >
                            {!member.picture && member.name.charAt(0).toUpperCase()}
                          </div>
                        ))}
                      </div>
                    </button>
                    <button
                      onClick={() => handleDeleteGroup(group._id)}
                      className="absolute top-2 right-2 text-red-600 hover:text-red-700 transition-colors"
                      title="Delete group"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M9,3V4H4V6H5V19A2,2 0 0,0 7,21H17A2,2 0 0,0 19,19V6H20V4H15V3H9M7,6H17V19H7V6M9,8V17H11V8H9M13,8V17H15V8H13Z" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Best Times Section - Below Calendar */}
        <div className="mb-8">
          <h3 className="text-lg font-bold text-black mb-4 font-montserrat" style={{ color: '#0d1321' }}>Best Times to Hang Out</h3>
          {loading ? (
            <div style={{ color: '#3e5c76' }} className="text-sm">Loading suggestions...</div>
          ) : freeSlots.length > 0 ? (
            <div className="flex gap-3 mb-3 overflow-x-auto">
              {freeSlots.map((slot, index) => (
                <div key={index} style={{ backgroundColor: '#f0ebd8', border: '1px solid #3e5c76' }} className="rounded p-2 text-xs flex-shrink-0">
                  <div className="font-medium" style={{ color: '#0d1321' }}>
                    {format(new Date(slot.start), 'MMM d')}
                  </div>
                  <div style={{ color: '#3e5c76', fontSize: '11px' }}>
                    {format(new Date(slot.start), 'h:mm a')} - {format(new Date(slot.end), 'h:mm a')}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ color: '#3e5c76' }} className="text-sm">No mutual free time found</div>
          )}
        </div>
      </div>
    </div>
  )
}