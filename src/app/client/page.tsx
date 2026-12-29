'use client';
import { Suspense, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Dashboard, { Loading } from '@/components/Dashboard';

export default function ClientPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!loading && user?.role !== 'client') router.replace(user ? '/trainer' : '/login');
  }, [user, loading, router]);

  if (loading || user?.role !== 'client') return <Loading/>;
  return <Suspense fallback={<Loading/>}><Dashboard client={user} key={user.id}/></Suspense>;
}
