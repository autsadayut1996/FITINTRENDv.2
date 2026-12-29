'use client';
import { LogIn } from 'lucide-react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { refresh } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }).catch(() => null);
    if (!res) {
      setError('เชื่อมต่อไม่ได้ กรุณาลองอีกครั้ง');
      setLoading(false);
      return;
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error === 'Invalid credentials' ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' : 'เข้าสู่ระบบไม่สำเร็จ');
      setLoading(false);
      return;
    }

    await refresh();
    router.push(data.user.role === 'trainer' ? '/trainer' : '/client');
  };

  return (
    <div className="flex items-center justify-center min-h-[82vh] px-4 py-6">
      <div className="card auth-card w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="auth-symbol"><LogIn size={25}/></div>
          <h1 className="text-2xl font-bold">เข้าสู่ระบบ</h1>
        </div>

        {error && <div className="bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg mb-4">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="label">อีเมล</label>
            <input id="email" type="email" className="input" value={email} onChange={e => setEmail(e.target.value)} required placeholder="example@email.com" />
          </div>
          <div>
            <label htmlFor="password" className="label">รหัสผ่าน</label>
            <input id="password" type="password" className="input" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" />
          </div>
          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-600 mt-4">
          ยังไม่มีบัญชี? <Link href="/register" className="text-lime-800 hover:underline">สมัครสมาชิก</Link>
        </p>
      </div>
    </div>
  );
}
