import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import QuickActions from '../components/QuickActions';
import ProcessingQueue from '../components/ProcessingQueue';
import UsageAnalytics from '../components/UsageAnalytics';
import SystemHealth from '../components/SystemHealth';
import './styles/Dashboard.css';

export default function Dashboard() {
  return (
    <div className="dashboard">
      <header className="page-header">
        <div>
          <h1>Welcome back, Creator</h1>
          <p className="subtitle">Ready to make something amazing today?</p>
        </div>
        <Link to="/editor/new" className="btn-primary cta-btn">
          <Plus size={20} /> New Project
        </Link>
      </header>

      {/* Quick Actions - Full Width */}
      <section className="dashboard-section full-width">
        <QuickActions />
      </section>

      {/* Analytics & Health - Side by Side */}
      <section className="dashboard-section two-column">
        <UsageAnalytics />
        <SystemHealth />
      </section>

      {/* Processing Queue - Full Width */}
      <section className="dashboard-section full-width">
        <ProcessingQueue />
      </section>
    </div>
  );
}
