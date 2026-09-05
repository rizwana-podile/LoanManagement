import React from 'react';
import { FolderOpen } from 'lucide-react';

const EmptyState = ({ icon: Icon = FolderOpen, title = 'No records found', description = 'There is currently no data to display.', action }) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center bg-white rounded-2xl border border-slate-100 shadow-sm">
      <div className="w-14 h-14 rounded-2xl bg-brand-50 flex items-center justify-center text-brand-600 mb-4">
        <Icon className="w-7 h-7" />
      </div>
      <h4 className="text-base font-bold text-slate-800 mb-1">{title}</h4>
      <p className="text-sm text-slate-500 max-w-sm mb-6">{description}</p>
      {action && action}
    </div>
  );
};

export default EmptyState;
