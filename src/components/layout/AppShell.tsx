import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  CalendarClock,
  Check,
  CheckCheck,
  ChevronDown,
  Kanban,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  RefreshCw,
  Settings,
  Users,
  UserSquare2,
  X,
} from 'lucide-react';
import growthChartImg from '../../assets/growth-chart.png';
import { useAuth } from '../../context/AuthContext';
import type { AppNotification } from '../../hooks/useNotifications';
import { getInitials, normalizeUpperName } from '../../lib/formatters';
import type { TeamSettings } from '../../types/crm';
import { BrandMark } from './BrandMark';
import { Footer } from './Footer';

interface AppShellProps {
  children: React.ReactNode;
  onOpenAddProspect: () => void;
  urgentFollowUpCount?: number;
  teamSettings?: TeamSettings | null;
  notifications?: AppNotification[];
  unreadNotificationCount?: number;
  notificationsLoading?: boolean;
  onRefreshNotifications?: () => void;
  onMarkNotificationRead?: (id: string) => void;
  onMarkAllNotificationsRead?: () => void;
}

function OurGoalCard({ teamSettings }: { teamSettings?: TeamSettings | null }) {
  const goalCount = teamSettings?.induction_goal ?? 10;
  const timeframeDays = teamSettings?.goal_timeframe_days ?? 60;

  return (
    <div aria-label="Our Goal" className="mt-5 pt-2">
      <div className="flex justify-center -mb-4 relative z-10">
        <img
          src={growthChartImg}
          alt="Growth progress chart"
          className="h-16 w-auto object-contain drop-shadow-[0_6px_12px_rgba(109,40,217,0.18)] select-none"
        />
      </div>
      <div className="glass-kpi-card rounded-2xl px-4 pt-6 pb-4 text-center">
        <p className="text-sm font-semibold text-[#1F1A17]">Our Goal</p>
        <p className="mt-1 text-4xl font-bold text-[#7D1928] leading-none">{goalCount}</p>
        <p className="mt-1.5 text-xs font-medium text-[#4A4254] leading-snug">
          New Members in {timeframeDays} Days
        </p>
      </div>
    </div>
  );
}

export function AppShell({
  children,
  onOpenAddProspect,
  urgentFollowUpCount = 0,
  teamSettings,
  notifications = [],
  unreadNotificationCount,
  notificationsLoading = false,
  onRefreshNotifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
}: AppShellProps) {
  const { profile, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const badgeCount =
    typeof unreadNotificationCount === 'number' ? unreadNotificationCount : urgentFollowUpCount;

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/prospects', label: 'Prospects', icon: UserSquare2 },
    { type: 'action' as const, label: 'Add Prospect', icon: PlusCircle },
    { to: '/follow-ups', label: 'Follow-ups', icon: CalendarClock, badge: urgentFollowUpCount },
    { to: '/pipeline', label: 'Pipeline', icon: Kanban },
    ...(isAdmin
      ? [
          { to: '/members', label: 'Members', icon: Users },
          { to: '/credentials', label: 'Login Credentials', icon: KeyRound },
        ]
      : []),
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
    <div className="min-h-screen flex flex-col app-lavender-stage text-[#1F1A17] overflow-x-clip">
      {/* Fixed Top BNI Burgundy Header (stays visible on scroll in desktop & mobile) */}
      <header className="fixed top-0 left-0 right-0 z-30 bg-[#7D1928] text-white border-b border-[#63121E] shadow-[0_4px_16px_-6px_rgba(63,10,20,0.4)]">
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

            <NavLink to="/dashboard" className="flex items-center min-w-0">
              <BrandMark compact />
            </NavLink>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Notifications Bell & Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  setNotificationsOpen((prev) => !prev);
                }}
                className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer"
                aria-label="Follow-up notifications"
                aria-expanded={notificationsOpen}
                aria-haspopup="dialog"
                title={
                  badgeCount > 0
                    ? `${badgeCount} unread notification(s)`
                    : 'All notifications read'
                }
              >
                <Bell className="h-5 w-5" />
                {badgeCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-4 min-w-[16px] px-1 rounded-full bg-[#FDF4E2] text-[#7D1928] text-[10px] font-bold flex items-center justify-center">
                    {badgeCount > 99 ? '99+' : badgeCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setNotificationsOpen(false)}
                  />
                  <div
                    role="dialog"
                    aria-label="Notifications"
                    className="absolute right-0 mt-1.5 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-white text-[#1F1A17] border border-[#E6DFD5] shadow-lg z-40 overflow-hidden"
                  >
                    <div className="px-3.5 py-2.5 border-b border-[#EFEAE2] flex items-center justify-between gap-2 bg-[#FAF8F5]">
                      <span className="text-xs font-semibold text-[#1F1A17]">
                        Notifications ({badgeCount} unread)
                      </span>
                      <div className="flex items-center gap-1.5">
                        {onRefreshNotifications && (
                          <button
                            type="button"
                            onClick={onRefreshNotifications}
                            aria-label="Refresh notifications"
                            className="p-1.5 rounded-md text-[#655C6E] hover:text-[#1F1A17] hover:bg-white cursor-pointer"
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${notificationsLoading ? 'animate-spin' : ''}`}
                            />
                          </button>
                        )}
                        {badgeCount > 0 && onMarkAllNotificationsRead && (
                          <button
                            type="button"
                            onClick={onMarkAllNotificationsRead}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-[#7D1928] hover:bg-[#F6EAEC] cursor-pointer"
                          >
                            <CheckCheck className="h-3.5 w-3.5" />
                            Mark all read
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="max-h-72 overflow-y-auto divide-y divide-[#EFEAE2]">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-6 text-center text-xs text-[#6E655F]">
                          You&apos;re all caught up! No unread notifications.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className="px-3.5 py-2.5 hover:bg-[#FAF8F5] transition-colors flex items-start gap-2.5 bg-[#FDFBFA]"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                onMarkNotificationRead?.(n.id);
                                setNotificationsOpen(false);
                                navigate(n.href);
                              }}
                              className="flex-1 min-w-0 text-left flex items-start gap-2.5 cursor-pointer"
                            >
                              <span
                                className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                                  n.kind === 'urgent' ? 'bg-[#7D1928]' : 'bg-[#6D28D9]'
                                }`}
                                aria-hidden="true"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium text-[#1F1A17] break-normal">
                                  {n.title}
                                </p>
                                <p className="text-[11px] text-[#6E655F] mt-0.5">{n.description}</p>
                              </div>
                            </button>
                            {onMarkNotificationRead && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onMarkNotificationRead(n.id);
                                }}
                                aria-label={`Mark ${n.title} as read`}
                                title="Mark as read"
                                className="p-1.5 rounded-md text-[#655C6E] hover:text-[#7D1928] hover:bg-[#F6EAEC] shrink-0 cursor-pointer"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>

                    <div className="px-3.5 py-2 border-t border-[#EFEAE2] bg-[#FAF8F5] flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setNotificationsOpen(false);
                          navigate('/follow-ups');
                        }}
                        className="text-xs font-medium text-[#7D1928] hover:underline cursor-pointer"
                      >
                        View Follow-ups
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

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
                    {normalizeUpperName(profile?.full_name)}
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
                      <p className="text-sm font-medium truncate">
                        {normalizeUpperName(profile?.full_name)}
                      </p>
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

      {/* Main Body: Stationary Desktop Sidebar + Independently Scrolling Content */}
      <div className="flex-1 pt-14 max-w-[1440px] w-full mx-auto flex items-stretch">
        <aside className="hidden lg:flex lg:flex-col lg:w-60 shrink-0 lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)] lg:overflow-y-auto border-r border-[#E4DCF0] bg-white/65 backdrop-blur-md px-3 py-5">
          <nav className="space-y-1" aria-label="Main navigation">
            {navItems.map((item) => renderNavLink(item))}
          </nav>

          <OurGoalCard teamSettings={teamSettings} />
        </aside>

        <main className="flex-1 min-w-0 min-h-[calc(100vh-3.5rem)] px-3 sm:px-6 py-5 pb-24 lg:pb-6 flex flex-col">
          <div className="flex-1">{children}</div>
          <Footer className="mt-auto pt-6" />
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
              <div className="flex items-center gap-2.5 bg-[#7D1928] px-3 py-2 rounded-lg">
                <BrandMark compact />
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

      {/* Mobile Bottom Navigation with iOS safe-area inset */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E4DCF0] px-1 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] grid grid-cols-5"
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
