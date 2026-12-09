import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useAuth, useLockCountdown } from '@/core/hooks';
import { Record } from './Turntable';
import { Erratum } from './ui';
import { issueInfo } from './utils';

/** Magazine cover. Rendered without the Layout. */
export default function Login() {
  const auth = useAuth();
  const [name, setName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [isNew, setIsNew] = useState<boolean | null>(null);
  const [checkedLock, setCheckedLock] = useState<number | null>(null);
  const issue = issueInfo();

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
    <div className='vn-root vn-cover'>
      <div className='vn-cover__disc' aria-hidden>
        <Record spinning />
        <span className='vn-tt__sheen' />
      </div>

      <header className='vn-cover__bar'>
        <span className='vn-kicker'>
          Vol. {issue.vol} / No. {issue.no}
        </span>
        <span className='vn-rule' aria-hidden />
        <span className='vn-kicker'>{issue.year} · Số đặc biệt</span>
      </header>

      <main className='vn-cover__grid'>
        <section className='vn-cover__hero'>
          <p className='vn-cover__mast'>Listen Together</p>
          <h1 className='vn-cover__title'>
            Nghe
            <br />
            <em>cùng</em>
            <br />
            nhau.
          </h1>
          <p className='vn-cover__issue'>
            Số phát hành dành riêng cho
            <strong>{name.trim() || 'bạn'}</strong>
          </p>
        </section>

        <form onSubmit={submit} className='vn-paper vn-cover__form'>
          <p className='vn-kicker'>Giấy mời · Admit one</p>
          <h2 className='vn-h3'>
            Bước vào <em>phòng nghe</em>
          </h2>

          <label className='vn-field'>
            <span className='vn-label'>01 — Tên của bạn</span>
            <input
              className='vn-input'
              placeholder='Ví dụ: Minh Anh'
              value={name}
              autoFocus
              autoComplete='username'
              onChange={(e) => setName(e.target.value)}
              onBlur={checkName}
            />
          </label>
          <label className='vn-field'>
            <span className='vn-label'>02 — Mã bí mật</span>
            <input
              className='vn-input'
              type='password'
              placeholder='••••'
              value={passcode}
              autoComplete={isNew ? 'new-password' : 'current-password'}
              onChange={(e) => setPasscode(e.target.value)}
            />
          </label>

          {isNew === true && (
            <p className='vn-note vn-note--inline'>
              Tên mới: sẽ được đăng ký (mã bí mật tối thiểu{' '}
              {auth.minPasscodeLength} ký tự).
            </p>
          )}
          {remaining && (
            <Erratum>Tên này đang bị khoá, còn {remaining}.</Erratum>
          )}
          {auth.error && !remaining && <Erratum>{auth.error}</Erratum>}

          <button
            className='vn-btn vn-btn--wide'
            disabled={auth.isPending || !name.trim() || !!remaining}
          >
            <span>
              {auth.isPending
                ? 'Đang xử lý...'
                : isNew
                  ? 'Đăng ký & vào'
                  : 'Đăng nhập'}
            </span>
            <ArrowRight size={18} strokeWidth={1.5} aria-hidden />
          </button>
        </form>
      </main>

      <footer className='vn-cover__foot'>
        <span>Đặt kim xuống. Cùng nghe.</span>
        <span>Side A</span>
      </footer>
    </div>
  );
}
