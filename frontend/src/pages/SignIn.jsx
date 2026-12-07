import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../data/AuthContext.jsx'
import { hasApi } from '../data/api.js'
import useTitle from '../lib/useTitle.js'
import ProfileForm from '../components/ProfileForm.jsx'
import styles from './Account.module.css'

// Exactly ten digits, as Indian mobile numbers are written without +91.
const PHONE = /^[6-9]\d{9}$/

// Only addresses inside the site may be returned to after signing in.
const safeReturn = (path) => (typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') ? path : '/profile')

export default function SignIn() {
  const { status, member, requestCode, verify } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const returnTo = safeReturn(location.state?.from)
  const [step, setStep] = useState('phone')
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [testCode, setTestCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const codeInput = useRef(null)

  const needsProfile = status === 'in' && member && !member.profileComplete
  useTitle(needsProfile ? 'Create your profile' : 'Sign in')

  useEffect(() => {
    if (status === 'in' && member?.profileComplete) navigate(returnTo, { replace: true })
  }, [status, member, navigate, returnTo])

  useEffect(() => {
    if (step === 'code') codeInput.current?.focus()
  }, [step])

  async function sendCode(event) {
    event.preventDefault()
    setError('')
    const digits = phone
    if (digits.length !== 10) return setError('Enter exactly 10 digits.')
    if (!PHONE.test(digits)) return setError('A mobile number starts with 6, 7, 8 or 9.')
    setBusy(true)
    try {
      const answer = await requestCode(digits)
      setTestCode(answer?.testMode ? answer.testCode ?? '' : '')
      setCode('')
      setStep('code')
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  async function checkCode(event) {
    event.preventDefault()
    setError('')
    if (!/^\d{4}$/.test(code)) return setError('Enter the 4-digit code.')
    setBusy(true)
    try {
      await verify(phone, code)
    } catch (failure) {
      setError(failure.message)
      setBusy(false)
    }
  }

  let panel
  if (needsProfile) {
    panel = (
      <>
        <p className="kicker">Step 3 of 3</p>
        <h1>Create your profile</h1>
        <p className={styles.lede}>Tell us where you are from. Your profile then shows the heritage of your native district.</p>
        <ProfileForm submitLabel="Create profile" onSaved={() => navigate(returnTo, { replace: true })} />
      </>
    )
  } else if (status === 'checking') {
    panel = <p className={styles.lede} role="status">Checking your sign-in…</p>
  } else if (step === 'code') {
    panel = (
      <>
        <p className="kicker">Step 2 of 3</p>
        <h1>Enter the code</h1>
        <p className={styles.lede}>We sent a one-time code to <strong>+91 {phone.slice(0, 5)} {phone.slice(5)}</strong>.</p>
        {testCode && (
          <p className={styles.notice}>
            <strong>Test mode.</strong> No text message is sent yet: use the code <strong className={styles.code}>{testCode}</strong> for any number.
          </p>
        )}
        <form className={styles.form} onSubmit={checkCode} noValidate>
          <label className={styles.field}>
            <span>One-time code</span>
            <input
              ref={codeInput}
              className={styles.codeInput}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
              maxLength={4}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="····"
              aria-describedby={error ? 'sign-in-error' : undefined}
            />
          </label>
          {error && <p id="sign-in-error" className={styles.error} role="alert">{error}</p>}
          <div className={styles.formActions}>
            <button className="button" type="submit" disabled={busy}>{busy ? 'Checking…' : 'Verify and continue'}</button>
            <button className="buttonGhost" type="button" onClick={() => { setStep('phone'); setError('') }}>Change number</button>
          </div>
        </form>
      </>
    )
  } else {
    panel = (
      <>
        <p className="kicker">Step 1 of 3</p>
        <h1>Sign in to explore</h1>
        <p className={styles.lede}>Places, maps and stories open once you sign in. New here? The same steps create your account, linked to your native place.</p>
        {!hasApi && (
          <p className={styles.notice}>This copy of the site runs without its server, so signing in is not available here.</p>
        )}
        <form className={styles.form} onSubmit={sendCode} noValidate>
          <label className={styles.field}>
            <span>Mobile number</span>
            <span className={styles.phone}>
              <span aria-hidden="true">+91</span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                pattern="[6-9][0-9]{9}"
                placeholder="9876543210"
                aria-describedby={error ? 'sign-in-error' : undefined}
              />
            </span>
          </label>
          {error && <p id="sign-in-error" className={styles.error} role="alert">{error}</p>}
          <div className={styles.formActions}>
            <button className="button" type="submit" disabled={busy || !hasApi}>{busy ? 'Sending…' : 'Send code'}</button>
          </div>
        </form>
        <p className={styles.small}>
          By continuing you accept the <Link to="/terms">terms of use</Link>. Read how we use your number in the <Link to="/privacy">privacy notice</Link>.
        </p>
      </>
    )
  }

  return (
    <div className={styles.split}>
      <aside className={`${styles.visual} onDark`} aria-hidden="true">
        <img src="/images/mysore-palace-1.jpg" alt="" />
        <div className={`glass ${styles.visualCard}`}>
          <p lang="kn">ನಿಮ್ಮ ಊರಿನ ಪರಂಪರೆ</p>
          <p className={styles.visualTitle}>The heritage of your home town, in one place.</p>
        </div>
      </aside>
      <section className={styles.panel}>
        <div className={styles.panelInner}>{panel}</div>
      </section>
    </div>
  )
}
