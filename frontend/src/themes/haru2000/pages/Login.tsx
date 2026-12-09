import { useState } from 'react';
import { Lock, Play, User } from 'lucide-react';
import { useAuth, useLockCountdown } from '@/core/hooks';
import DesktopBackdrop from '../components/Decor';
import Footer from '../components/Footer';
import {
  Boombox,
  Cassette,
  Cd,
  HeartSticker,
  IpodGadget,
} from '../components/Gadgets';
import { LoadingBar } from '../components/Meters';
import Window from '../components/Window';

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
    <div className='haru-root h-login'>
      <DesktopBackdrop />
      <div className='h-login-shell'>
        <div className='h-login-grid'>
          <Window
            title='Haru Welcome'
            icon='sparkles'
            tone='pink'
            titleTag='p'
            className='h-login-hello'
            bodyClassName='h-login-hello-body'
          >
            <h1 className='h-headline h-headline--xl'>
              Cuộc sống bạn muốn
              <br />
              đang <em>lặp lại.</em>
            </h1>
            <p className='h-hero-sub'>
              Nghe nhạc cùng nhau trên một chiếc desktop pastel đầy nốt nhạc.
              Đăng nhập để mở HaruPlayer 2000.
            </p>
            <div className='h-login-decor' aria-hidden='true'>
              <Cassette
                label='Our Mix Tape'
                emoji='💜'
                color='#ff74b1'
                className='h-login-tape'
              />
              <IpodGadget className='h-login-ipod' />
              <Cd className='h-login-cd' size={92} spinning />
            </div>
          </Window>

          <div className='h-login-side'>
            <Window
              title='Đăng nhập HaruPlayer 2000'
              icon='lock'
              className='h-login-win'
            >
              <form onSubmit={submit} className='h-login-form'>
                <HeartSticker className='h-login-sticker' />
                <p className='h-login-lead'>
                  Chào mừng đến Haru! Nhập tên và mã bí mật để vào nghe nhạc.
                </p>
                <label className='h-field'>
                  <span className='h-label'>
                    <User size={13} aria-hidden='true' /> Tên của bạn
                  </span>
                  <input
                    className='h-input'
                    placeholder='Tên của bạn'
                    value={name}
                    autoFocus
                    autoComplete='username'
                    onChange={(e) => setName(e.target.value)}
                    onBlur={checkName}
                  />
                </label>
                <label className='h-field'>
                  <span className='h-label'>
                    <Lock size={13} aria-hidden='true' /> Mã bí mật
                  </span>
                  <input
                    className='h-input'
                    type='password'
                    placeholder='Mã bí mật'
                    autoComplete={isNew ? 'new-password' : 'current-password'}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                  />
                </label>
                {isNew === true && (
                  <p className='h-note'>
                    Tên mới: sẽ được đăng ký (mã bí mật tối thiểu{' '}
                    {auth.minPasscodeLength} ký tự).
                  </p>
                )}
                {remaining && (
                  <p className='h-error' role='alert'>
                    Tên này đang bị khoá, còn <b>{remaining}</b>.
                  </p>
                )}
                {auth.error && !remaining && (
                  <p className='h-error' role='alert'>
                    {auth.error}
                  </p>
                )}
                {auth.isPending && <LoadingBar label='Đang đăng nhập...' />}
                <button
                  className='h-btn h-btn--lg'
                  disabled={auth.isPending || !name.trim() || !!remaining}
                >
                  <Play size={16} fill='currentColor' aria-hidden='true' />
                  {auth.isPending
                    ? 'Đang xử lý...'
                    : isNew
                      ? 'Đăng ký & vào'
                      : 'Đăng nhập'}
                </button>
              </form>
            </Window>
            <Boombox className='h-login-boombox' />
          </div>
        </div>
        <Footer />
      </div>
    </div>
  );
}
