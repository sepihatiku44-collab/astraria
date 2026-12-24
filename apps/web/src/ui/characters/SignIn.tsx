import { useState, type MouseEvent } from 'react';
import type { Account } from '../../network/account';

interface Props {
  /** null while the code for accounts loads. */
  account: Account | null;
  onSignedIn(): void;
  /** Play without an account. */
  onDevice(): void;
  onBack(): void;
}

export function SignIn({ account, onSignedIn, onDevice, onBack }: Props) {
  const [isNew, setIsNew] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Not onSubmit: a page inside a frame may be forbidden to send forms. Enter clicks the button too.
  const submit = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (!account || !event.currentTarget.form?.reportValidity()) return;
    setBusy(true);
    setMessage(null);
    const result = await (isNew
      ? account.signUp(email, password)
      : account.signIn(email, password));
    setBusy(false);
    if (!result.ok) setMessage(result.text);
    else if ('confirm' in result && result.confirm) {
      setIsNew(false);
      setMessage('Almost done! Open the link in the email that we sent you, then sign in here.');
    } else onSignedIn();
  };

  return (
    <div className="sign-in panel">
      <header>
        <h2>{isNew ? 'Create an account' : 'Sign in'}</h2>
        <button type="button" className="quiet" onClick={onBack}>
          Back
        </button>
      </header>
      <form>
        <label>
          Email
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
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
        <p role="status">{message}</p>
        <div className="row">
          <button type="submit" disabled={busy || !account} onClick={(event) => void submit(event)}>
            {busy ? 'One moment…' : isNew ? 'Create account' : 'Sign in'}
          </button>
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
        </div>
      </form>
      <button type="button" className="link" onClick={onDevice}>
        Play on this device without an account
      </button>
    </div>
  );
}
