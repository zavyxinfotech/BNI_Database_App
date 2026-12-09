import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  CalendarClock,
  ChevronDown,
  Kanban,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  Target,
  Users,
  UserSquare2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../lib/formatters';
import type { TeamSettings } from '../../types/crm';
import { Footer } from './Footer';

interface AppShellProps {
  children: React.ReactNode;
  onOpenAddProspect: () => void;
  urgentFollowUpCount?: number;
  teamSettings?: TeamSettings | null;
}

function OurGoalCard({ teamSettings }: { teamSettings?: TeamSettings | null }) {
  const goalCount = teamSettings?.induction_goal ?? 10;
  const timeframeDays = teamSettings?.goal_timeframe_days ?? 60;

  return (
    <div
      aria-label="Our Goal"
      className="mt-4 rounded-xl border border-[#E8D6B0] bg-[#FBF0D9] px-4 py-4 text-center"
    >
      <Target className="h-7 w-7 text-[#7D1928] mx-auto" aria-hidden="true" />
      <p className="mt-2 text-sm font-semibold text-[#1F1A17]">Our Goal</p>
      <p className="mt-1 text-4xl font-bold text-[#7D1928] leading-none">{goalCount}</p>
      <p className="mt-1.5 text-xs font-medium text-[#1F1A17] leading-snug">
        New Members in {timeframeDays} Days
      </p>
    </div>
  );
}

export function AppShell({
  children,
  onOpenAddProspect,
  urgentFollowUpCount = 0,
  teamSettings,
}: AppShellProps) {
  const { profile, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/prospects', label: 'Prospects', icon: UserSquare2 },
    { type: 'action' as const, label: 'Add Prospect', icon: PlusCircle },
    { to: '/follow-ups', label: 'Follow-ups', icon: CalendarClock, badge: urgentFollowUpCount },
    { to: '/pipeline', label: 'Pipeline', icon: Kanban },
    { to: '/members', label: 'Members', icon: Users },
    { to: '/reports', label: 'Reports', icon: BarChart3 },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const handleSignOut = async () => {
    setAccountMenuOpen(false);
    await signOut();
    navigate('/login', { replace: true });
  };

  const renderNavLink = (item: (typeof navItems)[number], onClickAfter?: () => void) => {
    const Icon = item.icon;
    if ('type' in item && item.type === 'action') {
      return (
        <button
          key={item.label}
          type="button"
          onClick={() => {
            onClickAfter?.();
            onOpenAddProspect();
          }}
          className="w-full flex items-center gap-3 px-3 py-2.5 min-h-[44px] rounded-lg text-sm font-medium text-[#7D1928] bg-[#F6EAEC] hover:bg-[#EFE0E3] transition-colors text-left cursor-pointer"
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span>{item.label}</span>
        </button>
      );
    }

    return (
      <NavLink
        key={item.to}
        to={item.to!}
        onClick={onClickAfter}
        className={({ isActive }) =>
          `flex items-center justify-between gap-3 px-3 py-2.5 min-h-[44px] rounded-lg text-sm font-medium transition-colors ${
            isActive
              ? 'bg-[#7D1928] text-white'
              : 'text-[#4B433E] hover:bg-[#F3EFE9] hover:text-[#1F1A17]'
          }`
        }
      >
        <span className="flex items-center gap-3">
          <Icon className="h-4 w-4 shrink-0" />
          <span>{item.label}</span>
        </span>
        {typeof item.badge === 'number' && item.badge > 0 && (
          <span className="rounded-full bg-[#FDF4E2] text-[#8A5A12] border border-[#F5E1B8] px-2 py-0.5 text-[11px] font-semibold">
            {item.badge}
          </span>
        )}
      </NavLink>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1F1A17]">
      {/* Top BNI Burgundy Header */}
      <header className="sticky top-0 z-30 bg-[#7D1928] text-white border-b border-[#63121E]">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-white/10"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <NavLink to="/dashboard" className="flex items-center gap-2.5 min-w-0 whitespace-nowrap">
              <img
                src="/bni-logo-white.png"
                alt="BNI"
                className="h-6 sm:h-7 w-auto object-contain shrink-0"
              />
              <span className="text-sm font-semibold tracking-wide truncate">
                TYCOON <span className="text-white/50 font-normal mx-1">|</span>{' '}
                <span className="font-medium text-white/90 text-xs sm:text-sm hidden sm:inline">
                  Growth Team CRM
                </span>
              </span>
            </NavLink>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Notification Bell linking to Follow-ups */}
            <NavLink
              to="/follow-ups"
              className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-white/10"
              aria-label="Follow-up notifications"
              title={
                urgentFollowUpCount > 0
                  ? `${urgentFollowUpCount} urgent follow-up(s)`
                  : 'All follow-ups up to date'
              }
            >
              <Bell className="h-5 w-5" />
              {urgentFollowUpCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-4 min-w-[16px] px-1 rounded-full bg-[#FDF4E2] text-[#7D1928] text-[10px] font-bold flex items-center justify-center">
                  {urgentFollowUpCount > 99 ? '99+' : urgentFollowUpCount}
                </span>
              )}
            </NavLink>

            {/* Account Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 min-h-[40px] pl-1.5 pr-2.5 py-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
              >
                <span className="h-8 w-8 rounded-full bg-white/15 border border-white/25 text-xs font-semibold flex items-center justify-center shrink-0">
                  {getInitials(profile?.full_name)}
                </span>
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-medium max-w-[140px] truncate">
                    {profile?.full_name}
                  </div>
                  <div className="text-[10px] text-white/75 capitalize">
                    {isAdmin ? 'Admin' : 'Member'}
                  </div>
                </div>
                <ChevronDown className="h-4 w-4 text-white/80 hidden sm:block" />
              </button>

              {accountMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setAccountMenuOpen(false)}
                  />
                  <div
                    role="menu"
                    className="absolute right-0 mt-1.5 w-56 rounded-xl bg-white text-[#1F1A17] border border-[#E6DFD5] py-1.5 z-40"
                  >
                    <div className="px-3.5 py-2 border-b border-[#EFEAE2]">
                      <p className="text-sm font-medium truncate">{profile?.full_name}</p>
                      <p className="text-xs text-[#6E655F]">
                        {profile?.mobile} · {isAdmin ? 'Admin' : 'Member'}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        navigate('/change-password');
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-[#1F1A17] hover:bg-[#FAF8F5] text-left"
                    >
                      <KeyRound className="h-4 w-4 text-[#6E655F]" />
                      Change Password
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-[#7D1928] hover:bg-[#F7ECEC] text-left"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Body: Desktop Sidebar + Content */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto flex">
        <aside className="hidden lg:flex lg:flex-col lg:w-60 shrink-0 border-r border-[#E6DFD5] bg-[#FDFBF8] px-3 py-5">
          <nav className="space-y-1" aria-label="Main navigation">
            {navItems.map((item) => renderNavLink(item))}
          </nav>

          <OurGoalCard teamSettings={teamSettings} />
        </aside>

        <main className="flex-1 min-w-0 px-3 sm:px-6 py-5 pb-24 lg:pb-8 flex flex-col">
          <div className="flex-1">{children}</div>
          <Footer className="mt-8 rounded-lg" />
        </main>
      </div>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-[#FDFBF8] h-full border-r border-[#E6DFD5] flex flex-col p-4 z-10">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6DFD5]">
              <div className="flex items-center gap-2 min-w-0 whitespace-nowrap bg-[#7D1928] text-white px-2.5 py-1.5 rounded-lg">
                <img
                  src="/bni-logo-white.png"
                  alt="BNI"
                  className="h-5 w-auto object-contain shrink-0"
                />
                <span className="text-xs font-semibold tracking-wide truncate">
                  TYCOON | Growth Team CRM
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#6E655F]"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="mt-4 space-y-1 flex-1 overflow-y-auto">
              {navItems.map((item) => renderNavLink(item, () => setMobileMenuOpen(false)))}
              <OurGoalCard teamSettings={teamSettings} />
            </nav>

            <button
              type="button"
              onClick={handleSignOut}
              className="mt-4 flex items-center gap-2.5 px-3 py-2.5 min-h-[44px] rounded-lg text-sm font-medium text-[#7D1928] hover:bg-[#F7ECEC]"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E6DFD5] px-1 py-1 grid grid-cols-5"
      >
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center min-h-[48px] rounded-lg text-[11px] font-medium ${
              isActive ? 'text-[#7D1928]' : 'text-[#6E655F]'
            }`
          }
        >
          <LayoutDashboard className="h-4 w-4 mb-0.5" />
          Dashboard
        </NavLink>
        <NavLink
          to="/prospects"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center min-h-[48px] rounded-lg text-[11px] font-medium ${
              isActive ? 'text-[#7D1928]' : 'text-[#6E655F]'
            }`
          }
        >
          <UserSquare2 className="h-4 w-4 mb-0.5" />
          Prospects
        </NavLink>
        <button
          type="button"
          onClick={onOpenAddProspect}
          className="flex flex-col items-center justify-center min-h-[48px] rounded-lg text-[11px] font-semibold text-[#7D1928]"
        >
          <PlusCircle className="h-5 w-5 mb-0.5" />
          Add
        </button>
        <NavLink
          to="/follow-ups"
          className={({ isActive }) =>
            `relative flex flex-col items-center justify-center min-h-[48px] rounded-lg text-[11px] font-medium ${
              isActive ? 'text-[#7D1928]' : 'text-[#6E655F]'
            }`
          }
        >
          <CalendarClock className="h-4 w-4 mb-0.5" />
          Follow-ups
          {urgentFollowUpCount > 0 && (
            <span className="absolute top-1 right-3 h-2 w-2 rounded-full bg-[#7D1928]" />
          )}
        </NavLink>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center min-h-[48px] rounded-lg text-[11px] font-medium text-[#6E655F]"
        >
          <Menu className="h-4 w-4 mb-0.5" />
          More
        </button>
      </nav>
    </div>
  );
}
