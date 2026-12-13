// Shared page shell rendering the persistent frosted-white Navbar above route content.
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
