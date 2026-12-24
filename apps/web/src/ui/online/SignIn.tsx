import { useState, type MouseEvent } from 'react';
import type { Account } from '../../network/account';

interface Props {
  account: Account;
  onSignedIn(): void;
  onBack(): void;
}

export function SignIn({ account, onSignedIn, onBack }: Props) {
  const [isNew, setIsNew] = useState(false);
  const [who, setWho] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const real = account.kind === 'password';

  // Not onSubmit: a page inside a frame may be forbidden to send forms. Enter clicks the button too.
  const submit = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (!event.currentTarget.form?.reportValidity()) return;
    setBusy(true);
    setMessage(null);
    const result = await (isNew ? account.signUp(who, password) : account.signIn(who, password));
    setBusy(false);
    if (!result.ok) setMessage(result.text);
    else if ('confirm' in result && result.confirm) {
      setIsNew(false);
      setMessage('Almost done! Open the link in the email that we sent you, then sign in here.');
    } else onSignedIn();
  };

  return (
    <main className="center">
      <form className="sign-in panel">
        <header>
          <h2>{isNew ? 'Create an account' : 'Sign in'}</h2>
          <button type="button" className="quiet" onClick={onBack}>
            Back
          </button>
        </header>
        <label>
          {real ? 'Email' : 'Name for testing'}
          <input
            type={real ? 'email' : 'text'}
            name="who"
            autoComplete={real ? 'email' : 'off'}
            required
            maxLength={real ? 200 : 40}
            value={who}
            onChange={(event) => setWho(event.target.value)}
          />
        </label>
        {real && (
          <label>
            Password{isNew && ', at least 8 letters or numbers'}
            <input
              type="password"
              name="password"
              autoComplete={isNew ? 'new-password' : 'current-password'}
              required
              minLength={isNew ? 8 : undefined}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
        )}
        {message && <p role="status">{message}</p>}
        <div className="row">
          <button type="submit" disabled={busy} onClick={(event) => void submit(event)}>
            {busy ? 'One moment…' : isNew ? 'Create account' : 'Sign in'}
          </button>
          {real && (
            <button
              type="button"
              className="quiet"
              onClick={() => {
                setIsNew(!isNew);
                setMessage(null);
              }}
            >
              {isNew ? 'I have an account' : 'I am new here'}
            </button>
          )}
        </div>
      </form>
    </main>
  );
}
