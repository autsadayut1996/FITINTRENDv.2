'use client';
import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import SummaryView from '@/components/SummaryView';
import type { ClientSummary } from '@/lib/summary';

export default function TrainerClientSummaryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, loading } = useAuth();
  const router = useRouter();
  const [summary, setSummary] = useState<ClientSummary | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && (!user || user.role !== 'trainer')) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (user?.role === 'trainer') {
      fetch(`/api/trainer/clients/summary?client_id=${id}`)
        .then(async (r) => {
          const data = await r.json();
          if (!r.ok) { setError(data.error || 'เกิดข้อผิดพลาด'); return; }
          setSummary(data.summary);
        });
    }
  }, [user, id]);

  if (loading || !user) return <div className="flex items-center justify-center min-h-[60vh] text-green-400 animate-pulse">กำลังโหลด...</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/trainer/clients" className="btn-secondary text-sm py-1.5 px-3">← กลับ</Link>
        <h1 className="text-xl font-bold">📊 สรุปผลลูกค้า</h1>
      </div>
      {error ? (
        <div className="card text-center py-12 text-gray-500">{error}</div>
      ) : !summary ? (
        <div className="text-center py-12 text-gray-500 animate-pulse">กำลังโหลด...</div>
      ) : (
        <SummaryView summary={summary} />
      )}
    </div>
  );
}
