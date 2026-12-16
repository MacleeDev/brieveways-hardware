"use client";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <div className="container-x py-24 text-center">
      <h1 className="font-display text-3xl font-bold uppercase">Something went wrong</h1>
      <p className="mt-2 text-steel">Please try again. If the problem continues, contact us.</p>
      <button onClick={reset} className="btn-primary mt-6">Try again</button>
    </div>
  );
}
