'use client';

import { useEffect } from 'react';
import { FileText, RefreshCw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="bg-[#0d1117] text-white">
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="max-w-md w-full p-8 rounded-xl border border-[#30363d] bg-[#161b22] text-center">
            <FileText className="w-16 h-16 mx-auto mb-4 text-red-400" />
            <h2 className="text-xl font-bold mb-2">Something went wrong!</h2>
            <p className="text-[#8b949e] mb-6">
              An unexpected error occurred. Please try again.
            </p>
            <button
              onClick={reset}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#58a6ff] text-white rounded-lg hover:bg-[#4090e0] transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}