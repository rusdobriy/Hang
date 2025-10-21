interface Group {
  id: string;
  name: string;
  members: Array<{
    id: string;
    name: string;
    picture?: string;
  }>;
}

interface GroupSelectorProps {
  groups: Group[];
  selectedGroup: string | null;
  onGroupSelect: (groupId: string) => void;
}

export default function GroupSelector({ groups, selectedGroup, onGroupSelect }: GroupSelectorProps) {
  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold text-gray-900">Your Groups</h2>
      </div>
      <div className="p-2">
        {groups.map((group) => (
          <button
            key={group.id}
            onClick={() => onGroupSelect(group.id)}
            className={`w-full text-left p-3 rounded-lg mb-2 transition-colors ${
              selectedGroup === group.id
                ? 'bg-blue-50 border-2 border-blue-200'
                : 'hover:bg-gray-50 border-2 border-transparent'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-gray-900">{group.name}</div>
                <div className="text-sm text-gray-500">
                  {group.members.length} member{group.members.length !== 1 ? 's' : ''}
                </div>
              </div>
              <div className="flex -space-x-2">
                {group.members.slice(0, 3).map((member) => (
                  <div
                    key={member.id}
                    className="w-8 h-8 rounded-full bg-gray-300 border-2 border-white flex items-center justify-center text-xs font-medium text-gray-600"
                    title={member.name}
                  >
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                ))}
                {group.members.length > 3 && (
                  <div className="w-8 h-8 rounded-full bg-gray-100 border-2 border-white flex items-center justify-center text-xs font-medium text-gray-500">
                    +{group.members.length - 3}
                  </div>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}