'use client';
import { Suspense, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Dashboard, { Loading } from '@/components/Dashboard';

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (user) router.replace(user.role === 'trainer' ? '/trainer' : '/client');
  }, [user, router]);

  if (loading || user) return <Loading/>;
  return <Suspense fallback={<Loading/>}><Dashboard /></Suspense>;
}
