import { useState } from 'react';
import { useAuth, useLockCountdown } from '@/core/hooks';
import { btn, card, errorBox, input } from './styles';

export default function Login() {
  const auth = useAuth();
  const [name, setName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [isNew, setIsNew] = useState<boolean | null>(null);
  const [checkedLock, setCheckedLock] = useState<number | null>(null);

  const lockedUntil = auth.lockedUntil ?? checkedLock;
  const remaining = useLockCountdown(lockedUntil);

  const checkName = async () => {
    if (!name.trim()) return setIsNew(null);
    const status = await auth.checkName(name);
    setIsNew(!status.exists);
    setCheckedLock(status.lockedUntil);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await auth.login(name, passcode);
  };

  return (
    <div className='flex min-h-screen items-center justify-center bg-slate-50 p-4'>
      <form
        onSubmit={submit}
        className={`${card} flex w-full max-w-sm flex-col gap-3`}
      >
        <h1 className='text-xl font-bold'>Listen Together</h1>
        <input
          className={input}
          placeholder='Tên của bạn'
          value={name}
          autoFocus
          onChange={(e) => setName(e.target.value)}
          onBlur={checkName}
        />
        <input
          className={input}
          type='password'
          placeholder='Mã bí mật'
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
        />
        {isNew === true && (
          <p className='text-sm text-slate-500'>
            Tên mới: sẽ được đăng ký (mã bí mật tối thiểu{' '}
            {auth.minPasscodeLength} ký tự).
          </p>
        )}
        {remaining && (
          <p className={errorBox}>Tên này đang bị khoá, còn {remaining}.</p>
        )}
        {auth.error && !remaining && <p className={errorBox}>{auth.error}</p>}
        <button
          className={btn}
          disabled={auth.isPending || !name.trim() || !!remaining}
        >
          {auth.isPending
            ? 'Đang xử lý...'
            : isNew
              ? 'Đăng ký & vào'
              : 'Đăng nhập'}
        </button>
      </form>
    </div>
  );
}
