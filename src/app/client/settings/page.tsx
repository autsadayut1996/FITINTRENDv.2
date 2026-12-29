'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';

export default function ClientSettingsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [optOut, setOptOut] = useState(false);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!loading && (!user || user.role !== 'client')) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (user?.role === 'client') {
      fetch('/api/client/settings').then((r) => r.json()).then((data) => {
        setOptOut(!!data.reminder_opt_out);
        setReady(true);
      });
    }
  }, [user]);

  const toggle = async () => {
    const next = !optOut;
    setSaving(true);
    setOptOut(next);
    await fetch('/api/client/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reminder_opt_out: next }),
    });
    setSaving(false);
  };

  if (loading || !user || !ready) return <div className="flex items-center justify-center min-h-[60vh] text-lime-800 animate-pulse">กำลังโหลด...</div>;

  return (
    <div className="max-w-md mx-auto px-4 py-8">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/client" className="btn-secondary text-sm py-1.5 px-3">← กลับ</Link>
        <h1 className="text-xl font-bold">ตั้งค่า</h1>
      </div>
      <div className="card">
        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" checked={!optOut} onChange={toggle} disabled={saving} className="w-5 h-5 accent-lime-600" />
          <span className="text-sm">รับอีเมลแจ้งเตือนประจำวัน</span>
        </label>
        <p className="text-xs text-gray-600 mt-2">เมื่อเปิดใช้งาน ระบบจะส่งอีเมลสรุปกำหนดการของวันนี้ให้คุณทุกเช้า</p>
      </div>
    </div>
  );
}
