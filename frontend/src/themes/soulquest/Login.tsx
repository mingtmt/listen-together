import { useState } from 'react';
import { useAuth, useLockCountdown } from '@/core/hooks';
import { Dialogue, Say } from './Dialogue';
import { Petals, Sprite } from './Pixel';
import { Stage } from './Scene';
import { Field, SongCard } from './ui';
import { btn, input } from './cls';

/** "NEW GAME / CONTINUE" title screen with the form as RPG dialogue. */
export default function Login() {
  const auth = useAuth();
  const [name, setName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [isNew, setIsNew] = useState<boolean | null>(null);
  const [checkedName, setCheckedName] = useState('');
  const [checkedLock, setCheckedLock] = useState<number | null>(null);

  const lockedUntil = auth.lockedUntil ?? checkedLock;
  const remaining = useLockCountdown(lockedUntil);

  const checkName = async () => {
    if (!name.trim()) return setIsNew(null);
    const status = await auth.checkName(name);
    setIsNew(!status.exists);
    setCheckedName(name.trim());
    setCheckedLock(status.lockedUntil);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await auth.login(name, passcode);
  };

  const prompt =
    isNew === true
      ? `Tên mới! Hành trình của bạn bắt đầu từ đây. Hãy đặt mã bí mật (tối thiểu ${auth.minPasscodeLength} ký tự).`
      : isNew === false
        ? `Chào mừng trở lại, ${checkedName}. Nhập mã bí mật để tiếp tục.`
        : 'Nhập tên của bạn.';

  return (
    <div className='sq-root sq-login'>
      <Petals count={12} />

      <div className='sq-login__grid'>
        {/* ---------- left: title ---------- */}
        <section className='sq-login__left'>
          <p className='sq-eyebrow'>
            <Sprite name='heart' px={2} className='sq-heart-color mr-2 inline-block' />
            LISTEN-MUSIC-TOGETHER
          </p>
          <h1 className='sq-bigtitle sq-bigtitle--xl'>
            <span>LISTEN</span>
            <span className='sq-bigtitle__hl'>TOGETHER</span>
          </h1>
          <p className='sq-sub'>
            PHÒNG NGHE NHẠC CÙNG NHAU
            <br />
            MỖI BÀI HÁT LÀ MỘT CHẶNG ĐƯỜNG
          </p>
          <ul className='sq-newgame' aria-hidden>
            <li data-on={isNew === true}>
              <Sprite name='heartRed' px={3} className='sq-newgame__cursor' />
              NEW GAME
            </li>
            <li data-on={isNew === false}>
              <Sprite name='heartRed' px={3} className='sq-newgame__cursor' />
              CONTINUE
            </li>
          </ul>
        </section>

        {/* ---------- center: scene + dialogue form ---------- */}
        <section className='sq-login__center'>
          <Stage size='fill' className='sq-login__stage' />
          <form onSubmit={submit} className='sq-login__form' noValidate>
            <Dialogue text={prompt}>
              <div className='sq-login__fields'>
                <Field label='Tên của bạn'>
                  <input
                    className={input}
                    value={name}
                    autoFocus
                    autoComplete='username'
                    maxLength={40}
                    onChange={(e) => setName(e.target.value)}
                    onBlur={checkName}
                  />
                </Field>
                <Field label='Mã bí mật'>
                  <input
                    className={input}
                    type='password'
                    value={passcode}
                    autoComplete={isNew ? 'new-password' : 'current-password'}
                    onChange={(e) => setPasscode(e.target.value)}
                  />
                </Field>
              </div>

              {remaining && (
                <Say tone='bad' className='mt-2'>
                  Bạn đã bị phong ấn... còn {remaining}.
                </Say>
              )}
              {auth.error && !remaining && (
                <Say tone='bad' alert className='mt-2'>
                  {auth.error}
                </Say>
              )}

              <div className='sq-login__submit'>
                <button
                  className={`${btn} sq-btn--wide`}
                  disabled={auth.isPending || !name.trim() || !!remaining}
                >
                  {auth.isPending ? (
                    'Đang xử lý...'
                  ) : isNew ? (
                    <>
                      NEW GAME <small>Đăng ký &amp; vào</small>
                    </>
                  ) : (
                    <>
                      CONTINUE <small>Đăng nhập</small>
                    </>
                  )}
                </button>
              </div>
            </Dialogue>
          </form>
        </section>

        {/* ---------- right: sample card ---------- */}
        <section className='sq-login__right' aria-hidden>
          <div className='sq-deck'>
            <SongCard
              as='div'
              title='MIXTAPE #01'
              lv={1}
              stats='LOFI · ĐÊM KHUYA · CHILL'
              quote='Mở nhạc lên, kể nhau nghe một ngày dài.'
              actions={
                <>
                  <span className='sq-btn'>PLAY</span>
                  <span className='sq-btn sq-btn--white'>SKIP</span>
                </>
              }
            />
          </div>
          <p className='sq-tagbox__t'>
            ÂM NHẠC CHẠM TỚI TIM
            <br />
            <span>KHI CHÚNG TA CÙNG NGHE</span>
          </p>
        </section>
      </div>
    </div>
  );
}
