import { NavLink } from 'react-router-dom';
import { Home, HelpCircle, Library, Brain, Settings } from 'lucide-react';

export default function Sidebar() {
  const navItems = [
    { to: '/', icon: Home, label: '首页' },
    { to: '/questions', icon: HelpCircle, label: '问题库' },
    { to: '/materials', icon: Library, label: '资料库' },
    { to: '/cognition', icon: Brain, label: '认知图谱' },
  ];

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden md:flex w-64 h-screen bg-gray-50 border-r border-gray-200 flex-col shrink-0">
        <div className="p-6">
          <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <Brain className="w-6 h-6 text-blue-600" />
            问知 (QuestionMind)
          </h1>
        </div>
        <nav className="flex-1 px-4 space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-600 font-medium'
                    : 'text-gray-600 hover:bg-gray-100'
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-200">
          <NavLink 
            to="/settings"
            className={({ isActive }) => 
              `flex items-center gap-3 px-4 py-3 w-full rounded-lg transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-600 font-medium'
                  : 'text-gray-600 hover:bg-gray-100'
              }`
            }
          >
            <Settings className="w-5 h-5" />
            设置
          </NavLink>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-gray-200 flex items-center justify-around z-50 px-2 pb-1">
        {[...navItems, { to: '/settings', icon: Settings, label: '设置' }].map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${
                isActive ? 'text-blue-600' : 'text-gray-500 hover:text-gray-900'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span className="text-[10px]">{item.label}</span>
          </NavLink>
        ))}
      </div>
    </>
  );
}
