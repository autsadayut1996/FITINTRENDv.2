'use client';
import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'client' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    }).catch(() => null);
    if (!res) {
      setError('เชื่อมต่อไม่ได้ กรุณาลองอีกครั้ง');
      setLoading(false);
      return;
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error === 'Email already registered' ? 'อีเมลนี้ลงทะเบียนแล้ว' : 'สมัครสมาชิกไม่สำเร็จ');
      setLoading(false);
      return;
    }

    router.push('/login');
  };

  return (
    <div className="flex items-center justify-center min-h-[82vh] px-4 py-6">
      <div className="card auth-card w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="auth-symbol"><UserPlus size={25}/></div>
          <h1 className="text-2xl font-bold">สมัครสมาชิก</h1>
        </div>

        {error && <div className="bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg mb-4">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="label">ชื่อ</label>
            <input id="name" className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required placeholder="ชื่อ-นามสกุล" />
          </div>
          <div>
            <label htmlFor="email" className="label">อีเมล</label>
            <input id="email" type="email" className="input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required placeholder="example@email.com" />
          </div>
          <div>
            <label htmlFor="password" className="label">รหัสผ่าน</label>
            <input id="password" type="password" className="input" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required placeholder="อย่างน้อย 6 ตัว" minLength={6} />
          </div>
          <div>
            <label htmlFor="role" className="label">ประเภทบัญชี</label>
            <select id="role" className="input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
              <option value="client">ลูกค้า</option>
              <option value="trainer">เทรนเนอร์</option>
            </select>
          </div>
          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? 'กำลังสมัคร...' : 'สมัครสมาชิก'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-600 mt-4">
          มีบัญชีแล้ว? <Link href="/login" className="text-lime-800 hover:underline">เข้าสู่ระบบ</Link>
        </p>
      </div>
    </div>
  );
}
