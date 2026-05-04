import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

export default function Layout() {
  return (
    <div className="flex flex-col md:flex-row h-screen w-screen overflow-hidden bg-white">
      <Sidebar />
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-gray-50 pb-16 md:pb-0">
        <Outlet />
      </main>
    </div>
  );
}
