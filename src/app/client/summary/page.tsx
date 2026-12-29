'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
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

  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (user?.role === 'client') {
      fetch('/api/client/summary').then(async r => {
        if (!r.ok) throw new Error();
        setSummary((await r.json()).summary);
      }).catch(() => setFailed(true));
    }
  }, [user]);

  if (failed) return <div role="alert" className="text-center py-20">โหลดสถิติไม่สำเร็จ <Link href="/client" className="btn-secondary">กลับหน้าหลัก</Link></div>;
  if (loading || !user || !summary) return <div className="flex items-center justify-center min-h-[60vh] text-lime-800 animate-pulse">กำลังโหลด...</div>;

  return (
    <div className="wrap subpage">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/client" className="round" aria-label="กลับ"><ChevronLeft/></Link>
        <h1 className="text-2xl font-bold">สถิติของฉัน</h1>
      </div>
      <SummaryView summary={summary} />
    </div>
  );
}
