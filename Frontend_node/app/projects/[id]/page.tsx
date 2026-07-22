'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

export default function ProjectRootPage() {
  const { id } = useParams();
  const router = useRouter();

  useEffect(() => {
    if (id && typeof id === 'string') {
      router.replace(`/projects/${id}/discovery`);
    }
  }, [id, router]);

  return (
    <div className="flex items-center justify-center h-full text-sm text-gray-400 p-8">
      Redirecting to project discovery...
    </div>
  );
}
