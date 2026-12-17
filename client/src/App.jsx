import { useEffect, useState } from 'react';
import {
  LogOut,
  Plus,
  Users,
  Wallet,
  PieChart,
  Receipt,
  ArrowRightLeft,
  Trash2,
} from 'lucide-react';
import { api, clearAuthSession, getStoredUser, getToken } from './api/client';
import AuthView from './components/AuthView';
import CreateGroupModal from './components/CreateGroupModal';
import BudgetOverview from './components/BudgetOverview';
import ExpensesTab from './components/ExpensesTab';
import BalancesTab from './components/BalancesTab';
import MembersTab from './components/MembersTab';

function uid(userObj) {
  return userObj?.id || userObj?._id || String(userObj || '');
}

export default function App() {
  const [user, setUser] = useState(() => getStoredUser());
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [activeGroupData, setActiveGroupData] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!getToken()) return;
    api.getMe().then(
      (res) => setUser(res.data.user),
      () => {
        clearAuthSession();
        setUser(null);
      }
    );
  }, []);

  async function loadGroups(preferredId) {
    setLoadingGroups(true);
    setError('');
    try {
      const res = await api.listGroups();
      const list = res.data.groups || [];
      setGroups(list);

      const targetId =
        preferredId && list.some((g) => g.id === preferredId)
          ? preferredId
          : list[0]?.id || '';
      setSelectedGroupId(targetId);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingGroups(false);
    }
  }

  async function loadGroupDetail(groupId) {
    if (!groupId) {
      setActiveGroupData(null);
      return;
    }
    try {
      const res = await api.getGroup(groupId);
      setActiveGroupData(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    if (user) {
      loadGroups();
    }
  }, [user?.id]);

  useEffect(() => {
    if (user && selectedGroupId) {
      loadGroupDetail(selectedGroupId);
    } else {
      setActiveGroupData(null);
    }
  }, [user?.id, selectedGroupId]);

  function handleLogout() {
    clearAuthSession();
    setUser(null);
    setGroups([]);
    setSelectedGroupId('');
    setActiveGroupData(null);
  }

  async function handleDeleteGroup() {
    if (!activeGroupData?.group) return;
    if (!window.confirm(`Delete "${activeGroupData.group.name}" and all its expenses?`)) {
      return;
    }
    try {
      await api.deleteGroup(activeGroupData.group.id);
      await loadGroups();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!user) {
    return <AuthView onAuthSuccess={(u) => setUser(u)} />;
  }

  const activeGroup = activeGroupData?.group;
  const activeSummary = activeGroupData?.summary;
  const isGroupAdmin = activeGroup?.members?.some(
    (m) => uid(m.user) === user.id && m.role === 'admin'
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="brand-pill">
            <Wallet size={18} />
            <span>SplitTrip</span>
          </div>

          <button
            type="button"
            className="btn primary full"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus size={16} />
            <span>New Trip / Group</span>
          </button>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-label">Your Groups</div>
          {loadingGroups ? (
            <p className="muted sm">Loading groups...</p>
          ) : groups.length === 0 ? (
            <p className="muted sm">No groups yet. Create one to start tracking.</p>
          ) : (
            <div className="group-list">
              {groups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`group-item ${g.id === selectedGroupId ? 'active' : ''}`}
                  onClick={() => setSelectedGroupId(g.id)}
                >
                  <div className="group-item-name">{g.name}</div>
                  <div className="group-item-meta">
                    <span>{g.members?.length || 0} members</span>
                    <span>{g.currency}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="avatar">{user.name?.charAt(0).toUpperCase()}</div>
            <div className="user-meta">
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            title="Sign out"
            onClick={handleLogout}
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      <main className="main-content">
        {error && <div className="alert error">{error}</div>}

        {!activeGroup ? (
          <div className="empty-state">
            <Wallet size={40} />
            <h2>Create your first trip or shared group</h2>
            <p className="muted">
              Track shared hostel bills, college trips, split expenses equally or by custom
              shares, and settle debts in the fewest possible transfers.
            </p>
            <button
              type="button"
              className="btn primary"
              onClick={() => setShowCreateModal(true)}
            >
              <Plus size={16} />
              <span>Create Group</span>
            </button>
          </div>
        ) : (
          <div className="stack-lg">
            <header className="group-header">
              <div>
                <div className="item-title-row">
                  <h2>{activeGroup.name}</h2>
                  <span className="badge">{activeGroup.currency}</span>
                </div>
                {activeGroup.description && (
                  <p className="muted">{activeGroup.description}</p>
                )}
              </div>

              {isGroupAdmin && (
                <button
                  type="button"
                  className="btn ghost sm danger-text"
                  onClick={handleDeleteGroup}
                >
                  <Trash2 size={14} />
                  <span>Delete Group</span>
                </button>
              )}
            </header>

            <nav className="tabs">
              <button
                type="button"
                className={activeTab === 'overview' ? 'active' : ''}
                onClick={() => setActiveTab('overview')}
              >
                <PieChart size={15} />
                <span>Budget Overview</span>
              </button>
              <button
                type="button"
                className={activeTab === 'expenses' ? 'active' : ''}
                onClick={() => setActiveTab('expenses')}
              >
                <Receipt size={15} />
                <span>Expenses</span>
              </button>
              <button
                type="button"
                className={activeTab === 'balances' ? 'active' : ''}
                onClick={() => setActiveTab('balances')}
              >
                <ArrowRightLeft size={15} />
                <span>Balances &amp; Settle</span>
              </button>
              <button
                type="button"
                className={activeTab === 'members' ? 'active' : ''}
                onClick={() => setActiveTab('members')}
              >
                <Users size={15} />
                <span>Members ({activeGroup.members?.length || 0})</span>
              </button>
            </nav>

            {activeTab === 'overview' && (
              <BudgetOverview group={activeGroup} summary={activeSummary} />
            )}

            {activeTab === 'expenses' && (
              <ExpensesTab
                group={activeGroup}
                currentUser={user}
                onMutated={() => loadGroupDetail(activeGroup.id)}
              />
            )}

            {activeTab === 'balances' && (
              <BalancesTab
                group={activeGroup}
                currentUser={user}
                onMutated={() => loadGroupDetail(activeGroup.id)}
              />
            )}

            {activeTab === 'members' && (
              <MembersTab
                group={activeGroup}
                currentUser={user}
                onUpdated={() => {
                  loadGroups(activeGroup.id);
                  loadGroupDetail(activeGroup.id);
                }}
              />
            )}
          </div>
        )}
      </main>

      {showCreateModal && (
        <CreateGroupModal
          onClose={() => setShowCreateModal(false)}
          onCreated={(created) => {
            setShowCreateModal(false);
            loadGroups(created.id);
          }}
        />
      )}
    </div>
  );
}
