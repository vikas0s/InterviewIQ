import React from 'react';
import { useNavigate } from 'react-router-dom';
import { HelpCircle, ArrowLeft, Home } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F8FC] px-4 text-center selection:bg-[#315EFB]/15 selection:text-[#315EFB]">
      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#EEF2FE] text-[#315EFB] shadow-xs mb-6">
        <HelpCircle className="h-8 w-8" />
      </div>
      <h1 className="font-display text-4xl sm:text-6xl font-extrabold text-[#172033]">
        404
      </h1>
      <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#172033]">
        Page Not Found
      </h2>
      <p className="mt-2 max-w-sm text-sm text-[#758097]">
        The page you are looking for does not exist or has been moved.
      </p>

      <div className="mt-8 flex gap-3">
        <Button variant="secondary" onClick={() => navigate(-1)} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          <span>Go Back</span>
        </Button>
        <Button onClick={() => navigate('/')} className="gap-2">
          <Home className="h-4 w-4" />
          <span>Return Home</span>
        </Button>
      </div>
    </div>
  );
};

export default NotFoundPage;
