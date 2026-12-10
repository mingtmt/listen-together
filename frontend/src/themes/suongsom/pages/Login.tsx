import { useState } from 'react';
import { ArrowRight, LoaderCircle, LockKeyhole, UserRound } from 'lucide-react';
import { useAuth, useLockCountdown } from '@/core/hooks';
import Wallpaper from '../parts/Wallpaper';
import { greeting, hhmm, longDate, useNow } from '../parts/clock';
import { cx } from '../parts/cx';

/** GNOME-style lock screen over the dawn wallpaper. */
export default function Login() {
  const auth = useAuth();
  const now = useNow();
  const [name, setName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [isNew, setIsNew] = useState<boolean | null>(null);
  const [checkedLock, setCheckedLock] = useState<number | null>(null);
  const [step, setStep] = useState<'name' | 'pass'>('name');

  const remaining = useLockCountdown(auth.lockedUntil ?? checkedLock);

  const checkName = async () => {
    if (!name.trim()) return;
    const status = await auth.checkName(name);
    setIsNew(!status.exists);
    setCheckedLock(status.lockedUntil);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 'name') {
      if (!name.trim()) return;
      await checkName();
      setStep('pass');
      return;
    }
    const ok = await auth.login(name, passcode);
    if (!ok) setPasscode('');
  };

  const initial = name.trim().slice(0, 1).toUpperCase();

  return (
    <div className='ss-root ss-lock'>
      <Wallpaper variant='dawn' />

      <div className='ss-lock__clock' aria-hidden={step === 'pass'}>
        <p className='ss-lock__time tabular-nums'>{hhmm(now)}</p>
        <p className='ss-lock__date'>{longDate(now)}</p>
      </div>

      <form className='ss-lock__card' onSubmit={submit} aria-label='Đăng nhập'>
        <span
          className={cx('ss-lock__avatar', initial && 'has-initial')}
          aria-hidden
        >
          {initial || <UserRound size={40} strokeWidth={1.5} />}
        </span>
        <p className='ss-lock__hello'>
          {step === 'pass' ? name.trim() : `${greeting(now)}!`}
        </p>
        <p className='ss-lock__hint'>
          {step === 'name'
            ? 'Nhập tên để vào phòng nghe nhạc'
            : isNew
              ? `Tên mới: đặt mã bí mật (ít nhất ${auth.minPasscodeLength} ký tự) để đăng ký`
              : 'Nhập mã bí mật để mở khoá'}
        </p>

        {step === 'name' ? (
          <label className='ss-lock__entry'>
            <span className='sr-only'>Tên của bạn</span>
            <UserRound size={16} aria-hidden />
            <input
              autoFocus
              autoComplete='username'
              placeholder='Tên của bạn'
              value={name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
            />
            <button
              type='submit'
              className='ss-lock__go'
              disabled={!name.trim()}
              aria-label='Tiếp tục'
            >
              <ArrowRight size={16} />
            </button>
          </label>
        ) : (
          <label className={cx('ss-lock__entry', auth.error && 'is-error')}>
            <span className='sr-only'>Mã bí mật</span>
            <LockKeyhole size={16} aria-hidden />
            <input
              autoFocus
              type='password'
              autoComplete={isNew ? 'new-password' : 'current-password'}
              placeholder='Mã bí mật'
              value={passcode}
              disabled={!!remaining}
              onChange={(e) => setPasscode(e.target.value)}
            />
            <button
              type='submit'
              className='ss-lock__go'
              disabled={auth.isPending || !passcode || !!remaining}
              aria-label={isNew ? 'Đăng ký và vào' : 'Mở khoá'}
            >
              {auth.isPending ? (
                <LoaderCircle size={16} className='ss-spin' />
              ) : (
                <ArrowRight size={16} />
              )}
            </button>
          </label>
        )}

        <div className='ss-lock__msg' role='status' aria-live='polite'>
          {remaining ? (
            <p className='is-error'>
              Tên này đang bị khoá, thử lại sau {remaining}.
            </p>
          ) : auth.error ? (
            <p className='is-error'>{auth.error}</p>
          ) : null}
        </div>

        {step === 'pass' && (
          <button
            type='button'
            className='ss-lock__switch'
            onClick={() => {
              setStep('name');
              setPasscode('');
              setIsNew(null);
              setCheckedLock(null);
            }}
          >
            Không phải {name.trim()}? Đổi tên
          </button>
        )}
      </form>

      <p className='ss-lock__foot'>Listen Together · Sương Sớm</p>
    </div>
  );
}
