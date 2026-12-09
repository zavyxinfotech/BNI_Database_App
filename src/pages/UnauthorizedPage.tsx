import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

export function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white border border-[#E6DFD5] rounded-xl p-6 text-center">
        <div className="mx-auto h-11 w-11 rounded-full bg-[#F6EAEC] text-[#7D1928] flex items-center justify-center mb-3">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <h1 className="text-lg font-semibold text-[#1F1A17]">Access Restricted</h1>
        <p className="text-sm text-[#6E655F] mt-1.5">
          You do not have permission to view this page. Privileged actions are restricted to chapter Admins.
        </p>
        <Link
          to="/dashboard"
          className="mt-5 inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#7D1928] text-white text-sm font-medium hover:bg-[#641320]"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
