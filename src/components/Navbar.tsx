'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
import { BookOpen, ChartNoAxesCombined, ChevronDown, Dumbbell, House, LogOut, Plus, Settings, Users, Utensils, UserRound } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const path = usePathname();
  const view = useSearchParams().get('view');
  const isTrainer = user?.role === 'trainer';
  const demo = !user && path === '/';
  const home = !user ? '/' : isTrainer ? '/trainer' : '/client';
  const items = isTrainer ? [
    { icon: House, name: 'ภาพรวม', href: home, active: path === home || path.startsWith('/trainer/programs') },
    { icon: Users, name: 'ลูกค้า', href: '/trainer/clients', active: path.startsWith('/trainer/clients') },
    { icon: BookOpen, name: 'คลังท่า', href: '/exercise-library', active: path === '/exercise-library' },
  ] : [
    { icon: House, name: 'ภาพรวม', href: home, active: path === home && !view },
    { icon: ChartNoAxesCombined, name: 'สถิติ', href: demo ? '/?view=stats' : '/client/summary', active: view === 'stats' || path === '/client/summary' },
    { icon: Utensils, name: 'อาหาร', href: demo ? '/?view=food' : '/client/food', active: view === 'food' || path === '/client/food' },
    { icon: Dumbbell, name: 'โปรแกรม', href: home + '?view=programs', active: view === 'programs' || path.startsWith('/client/programs') },
  ];
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function dismiss(e: PointerEvent) {
      if (!menu.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);

  return (
    <header className="site-header">
      <div className="wrap topbar">
        <Link href={home} className="brand">
          <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden><rect width="40" height="40" rx="13" fill="#b3ef43"/><path d="M15 8H34L30 15H11ZM10 18H28L24 25H16L12 33H4Z" fill="currentColor"/></svg>
          FitInTrend
        </Link>
        {(demo || user) && <nav aria-label="เมนูหลัก" className="primary-nav">
          {items.map(({ icon: Icon, name, href, active }) => (
            <Link key={href} href={href} aria-current={active ? 'page' : undefined}>
              <Icon size={19}/>{name}
            </Link>
          ))}
          {!isTrainer && <Link className="nav-add" aria-label="เพิ่มอาหาร" href={demo ? '/?view=food&add=1' : '/client/food?add=1'}><Plus size={25}/></Link>}
        </nav>}
        {!user ? (
          <div className="auth-links">
            <Link href="/login">เข้าสู่ระบบ</Link>
            <Link href="/register" className="btn-primary">สมัครสมาชิก</Link>
          </div>
        ) : (
          <div className="relative" ref={menu} onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
            <button className="account" aria-expanded={open} onClick={() => setOpen(!open)}>
              <UserRound size={18}/><span className="truncate max-w-32">{user.name}</span><ChevronDown size={16}/>
            </button>
            {open && <div className="popup" onClick={() => setOpen(false)}>
              <div>{isTrainer ? 'เทรนเนอร์' : 'ลูกค้า'} · {user.name}</div>
              <Link href="/exercise-library"><BookOpen size={18}/>คลังท่าออกกำลังกาย</Link>
              {!isTrainer && <Link href="/client/settings"><Settings size={18}/>ตั้งค่า</Link>}
              <button onClick={logout}><LogOut size={18}/>ออกจากระบบ</button>
            </div>}
          </div>
        )}
      </div>
    </header>
  );
}
