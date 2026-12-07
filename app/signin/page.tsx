import { Suspense } from 'react';
import SignInForm from './form';

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-sm text-sm text-muted-foreground">Loading…</div>}>
      <SignInForm />
    </Suspense>
  );
}
