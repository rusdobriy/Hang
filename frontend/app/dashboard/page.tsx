'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import CalendarView from '../../components/CalendarView'
import GroupSelector from '../../components/GroupSelector'
import CreateGroupModal from '../../components/CreateGroupModal'
import UserMenu from '../../components/UserMenu'
import { format, addDays, startOfWeek } from 'date-fns'

interface Group {
  id: string;
  name: string;
  members: Array<{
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

  // Fetch user data
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000'}/api/auth/user`, {
          credentials: 'include'
        })
        if (response.ok) {
          const data = await response.json()
          setUserName(data.name || data.email?.split('@')[0] || 'User')
        }
      } catch (error) {
        console.error('Failed to fetch user data:', error)
      }
    }

    fetchUserData()
  }, [])

  // Mock data for development
  useEffect(() => {
    // Simulate API call
    const mockGroups: Group[] = [
      {
        id: '1',
        name: 'College Friends',
        members: [
          { id: '1', name: 'John Doe', picture: '/api/placeholder/32/32' },
          { id: '2', name: 'Jane Smith', picture: '/api/placeholder/32/32' },
          { id: '3', name: 'Mike Johnson', picture: '/api/placeholder/32/32' }
        ]
      },
      {
        id: '2',
        name: 'Work Team',
        members: [
          { id: '1', name: 'John Doe', picture: '/api/placeholder/32/32' },
          { id: '4', name: 'Sarah Wilson', picture: '/api/placeholder/32/32' }
        ]
      }
    ]
    
    setGroups(mockGroups)
    if (mockGroups.length > 0) {
      setSelectedGroup(mockGroups[0].id)
    }
  }, [])

  useEffect(() => {
    if (selectedGroup) {
      fetchGroupAvailability(selectedGroup)
    }
  }, [selectedGroup])

  const fetchGroupAvailability = async (groupId: string) => {
    setLoading(true)
    try {
      // Mock free time slots for development
      const mockFreeSlots: FreeSlot[] = [
        {
          start: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), // Day after tomorrow
          end: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000).toISOString(),
          duration: 120
        },
        {
          start: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(), // 4 days from now
          end: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000).toISOString(),
          duration: 180
        }
      ]
      
      setFreeSlots(mockFreeSlots)
    } catch (error) {
      console.error('Failed to fetch group availability:', error)
    } finally {
      setLoading(false)
    }
  }

  const selectedGroupData = groups.find(g => g.id === selectedGroup)

  const handleCreateGroup = (groupName: string) => {
    const newGroup: Group = {
      id: (groups.length + 1).toString(),
      name: groupName,
      members: []
    }
    setGroups([...groups, newGroup])
    setSelectedGroup(newGroup.id)
    setIsCreateModalOpen(false)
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
            <UserMenu userName={userName} onLogout={handleLogout} />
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
                <h3 className="text-lg font-bold text-black mb-2 font-montserrat">
                  {selectedGroupData.name} Calendar
                </h3>
                <p className="text-sm text-gray-600 mb-6">
                  Showing availability for {selectedGroupData.members.length} members
                </p>
                
                <CalendarView
                  group={selectedGroupData}
                  freeSlots={freeSlots}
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
                  <button
                    key={group.id}
                    onClick={() => setSelectedGroup(group.id)}
                    style={{
                      borderColor: selectedGroup === group.id ? '#0d1321' : '#3e5c76'
                    }}
                    className="w-full text-left flex flex-col items-start p-3 rounded-lg border-2 transition-all"
                  >
                    <div className="font-semibold" style={{ color: '#0d1321' }}>{group.name}</div>
                    <div className="text-xs mt-1" style={{ color: '#3e5c76' }}>{group.members.length} members</div>
                    <div className="flex -space-x-1 mt-2">
                      {group.members.slice(0, 3).map((member) => (
                        <div
                          key={member.id}
                          style={{ backgroundColor: '#3e5c76' }}
                          className="w-5 h-5 rounded-full border border-white flex items-center justify-center text-xs font-medium text-white"
                          title={member.name}
                        >
                          {member.name.charAt(0).toUpperCase()}
                        </div>
                      ))}
                    </div>
                  </button>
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
          <button style={{ backgroundColor: '#1d2d44', color: '#f0ebd8' }} className="px-3 py-1 text-sm rounded hover:opacity-90 font-medium transition-opacity">
            Request Event
          </button>
        </div>
      </div>
    </div>
  )
}