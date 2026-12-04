import type { ReactNode } from 'react';
import {
  Bell,
  Cards,
  CheckCircle,
  DeviceMobile,
  FileText,
  Gear,
  Gift,
  House,
  ListChecks,
  UserCircle,
  UsersThree,
} from '@phosphor-icons/react';

export interface NavItem {
  label: string;
  path: string;
  icon: ReactNode;
  match: string;
}

export const NAV_ITEMS: Record<string, NavItem[]> = {
  platform_admin: [
    { label: 'Dashboard', path: '/', icon: <House size={20} />, match: '/' },
    { label: 'Cases', path: '/cases', icon: <Cards size={20} />, match: '/cases' },
    {
      label: 'Requirements',
      path: '/requirements',
      icon: <ListChecks size={20} />,
      match: '/requirements',
    },
    { label: 'Guidance', path: '/guidance', icon: <FileText size={20} />, match: '/guidance' },
    {
      label: 'Points & referrals',
      path: '/rewards',
      icon: <Gift size={20} />,
      match: '/rewards',
    },
    {
      label: 'Notifications',
      path: '/notifications',
      icon: <Bell size={20} />,
      match: '/notifications',
    },
    { label: 'Settings', path: '/settings', icon: <Gear size={20} />, match: '/settings' },
  ],
  agency_owner: [
    { label: 'Dashboard', path: '/', icon: <House size={20} />, match: '/' },
    { label: 'Cases', path: '/cases', icon: <Cards size={20} />, match: '/cases' },
    { label: 'Reviews', path: '/reviews', icon: <ListChecks size={20} />, match: '/reviews' },
    {
      label: 'Points & referrals',
      path: '/rewards',
      icon: <Gift size={20} />,
      match: '/rewards',
    },
    {
      label: 'Notifications',
      path: '/notifications',
      icon: <Bell size={20} />,
      match: '/notifications',
    },
    { label: 'Settings', path: '/settings', icon: <Gear size={20} />, match: '/settings' },
  ],
  agent_staff: [
    { label: 'Dashboard', path: '/', icon: <House size={20} />, match: '/' },
    { label: 'Cases', path: '/cases', icon: <Cards size={20} />, match: '/cases' },
    { label: 'Reviews', path: '/reviews', icon: <ListChecks size={20} />, match: '/reviews' },
    {
      label: 'Points & referrals',
      path: '/rewards',
      icon: <Gift size={20} />,
      match: '/rewards',
    },
    {
      label: 'Notifications',
      path: '/notifications',
      icon: <Bell size={20} />,
      match: '/notifications',
    },
    { label: 'Settings', path: '/settings', icon: <Gear size={20} />, match: '/settings' },
  ],
  client_viewer: [
    { label: 'Home', path: '/', icon: <House size={20} />, match: '/' },
    { label: 'My cases', path: '/cases', icon: <Cards size={20} />, match: '/cases' },
    {
      label: 'Feature phone',
      path: '/ussd',
      icon: <DeviceMobile size={20} />,
      match: '/ussd',
    },
    {
      label: 'Find an agent',
      path: '/agents',
      icon: <UsersThree size={20} />,
      match: '/agents',
    },
    {
      label: 'Points & referrals',
      path: '/rewards',
      icon: <Gift size={20} />,
      match: '/rewards',
    },
    {
      label: 'Notifications',
      path: '/notifications',
      icon: <Bell size={20} />,
      match: '/notifications',
    },
    { label: 'Profile', path: '/settings', icon: <UserCircle size={20} />, match: '/settings' },
  ],
  driver: [
    {
      label: 'Check-in',
      path: '/check-in',
      icon: <CheckCircle size={20} />,
      match: '/check-in',
    },
  ],
};

export function navItemsFor(role: string | undefined): NavItem[] {
  return NAV_ITEMS[role ?? ''] ?? NAV_ITEMS['agent_staff'] ?? [];
}

export function phoneItemsFor(role: string | undefined): NavItem[] {
  const items = navItemsFor(role);
  if (role === 'driver') return items;
  // One row, at most six destinations; shorter display labels live in PhoneNav.
  return items.slice(0, 6);
}

export function isCurrentNav(pathname: string, item: NavItem): boolean {
  if (item.match === '/') return pathname === '/';
  if (item.match === '/cases') return pathname.startsWith('/cases');
  return pathname.startsWith(item.match);
}

export function pageTitleFor(pathname: string): { title: string; crumb?: string } {
  if (pathname === '/') return { title: 'Dashboard' };
  if (pathname.startsWith('/cases/')) {
    const parts = pathname.split('/').filter(Boolean);
    return { title: parts[2] ? titleFromTab(parts[2]) : 'Case details', crumb: 'Cases' };
  }
  if (pathname.startsWith('/cases')) return { title: 'Cases' };
  if (pathname === '/reviews') return { title: 'Reviews' };
  if (pathname.startsWith('/rewards')) return { title: 'Points & referrals' };
  if (pathname.startsWith('/agents')) return { title: 'Find an agent' };
  if (pathname.startsWith('/requirements')) return { title: 'Requirements' };
  if (pathname.startsWith('/guidance')) return { title: 'Guidance' };
  if (pathname.startsWith('/notifications')) return { title: 'Notifications' };
  if (pathname.startsWith('/settings')) return { title: 'Profile' };
  if (pathname.startsWith('/status')) return { title: 'Status and limits' };
  if (pathname.startsWith('/check-in')) return { title: 'Check-in' };
  if (pathname.startsWith('/demo')) return { title: 'Demo tools' };
  if (pathname.startsWith('/ussd')) return { title: 'Feature phone' };
  if (pathname.startsWith('/agent-check')) return { title: 'Agent-assisted check' };
  return { title: 'Not found' };
}

function titleFromTab(tab: string): string {
  return (
    {
      overview: 'Overview',
      documents: 'Documents',
      review: 'Review',
      payments: 'Payments',
      activity: 'Activity',
    }[tab] ?? 'Case details'
  );
}
