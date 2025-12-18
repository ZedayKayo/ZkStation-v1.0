import { Outlet, NavLink } from 'react-router-dom';
import { LayoutDashboard, Video, FolderOpen, Settings, HelpCircle, Layers, Youtube } from 'lucide-react';

export default function Layout() {
  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="main-sidebar">
        <div className="sidebar-header">
          <img src="/zkstation-logo.png" alt="ZkStation" className="logo-icon" />
          <h2>ZkStation</h2>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <LayoutDashboard size={20} />
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/editor/new" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <Video size={20} />
            <span>Create Project</span>
          </NavLink>
          <NavLink to="/assets" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <FolderOpen size={20} />
            <span>Assets</span>
          </NavLink>
          <NavLink to="/templates" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <Layers size={20} />
            <span>Remotion Temps</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <NavLink to="/youtube" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <Youtube size={20} />
            <span>YouTube</span>
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <Settings size={20} />
            <span>Settings</span>
          </NavLink>
          <NavLink to="/help" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <HelpCircle size={20} />
            <span>Help</span>
          </NavLink>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content-area">
        <Outlet />
      </main>

      <style>{`
        .app-layout {
          display: flex;
          height: 100vh;
          background-color: var(--bg-primary);
          color: var(--text-primary);
        }

        .main-sidebar {
          width: 340px;
          background-color: var(--bg-secondary);
          border-right: 1px solid var(--border-color);
          display: flex;
          flex-direction: column;
          padding: 1.5rem;
        }

        .sidebar-header {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          margin-bottom: 2.5rem;
        }

        .logo-icon {
          width: 40px;
          height: 40px;
          border-radius: var(--radius-md);
          object-fit: contain;
        }

        .sidebar-header h2 {
          font-family: "Rubik Wet Paint", system-ui;
          font-size: 2.25rem;
          font-weight: 400;
          font-style: normal;
          letter-spacing: 0px;
        }

        .sidebar-nav {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          flex: 1;
        }

        .nav-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.75rem 1rem;
          border-radius: var(--radius-md);
          color: var(--text-secondary);
          text-decoration: none;
          transition: all 0.2s;
          font-weight: 500;
        }

        .nav-item:hover {
          background-color: var(--bg-tertiary);
          color: var(--text-primary);
        }

        .nav-item.active {
          background-color: var(--accent-primary);
          color: white;
        }

        .sidebar-footer {
          border-top: 1px solid var(--border-color);
          padding-top: 1rem;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .main-content-area {
          flex: 1;
          overflow-y: auto;
          padding: 2rem;
        }
      `}</style>
    </div>
  );
}
