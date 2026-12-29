'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import SummaryView from '@/components/SummaryView';
import type { ClientSummary } from '@/lib/summary';

export default function ClientSummaryPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [summary, setSummary] = useState<ClientSummary | null>(null);

  useEffect(() => {
    if (!loading && (!user || user.role !== 'client')) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (user?.role === 'client') {
      fetch('/api/client/summary').then((r) => r.json()).then((data) => setSummary(data.summary));
    }
  }, [user]);

  if (loading || !user || !summary) return <div className="flex items-center justify-center min-h-[60vh] text-green-400 animate-pulse">กำลังโหลด...</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/client" className="btn-secondary text-sm py-1.5 px-3">← กลับ</Link>
        <div>
          <h1 className="text-xl font-bold">📊 สรุปผลของฉัน</h1>
          <p className="text-gray-500 text-sm">ภาพรวมความก้าวหน้าการออกกำลังกายและโภชนาการ</p>
        </div>
      </div>
      <SummaryView summary={summary} />
    </div>
  );
}
