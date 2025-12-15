import { Search, Plus, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onAddCamera: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export function Header({
  searchQuery,
  onSearchChange,
  onAddCamera,
  onRefresh,
  isRefreshing,
}: HeaderProps) {
  return (
    <div className="glass-card px-6 py-4 flex items-center justify-between gap-6 relative overflow-hidden group">

      <div className="relative">
        <h1 className="m-0 text-gray-100">
          Camera Management
        </h1>
        <p className="text-sm text-gray-400 m-0 mt-1">
          Monitor and control your camera infrastructure
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 relative">
        {/* Search */}
        <div className="relative group/search">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within/search:text-blue-400 transition-colors" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search cameras..."
            className="w-64 pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-sm text-gray-100 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:bg-white/10 transition-all"
          />
        </div>

        {/* Refresh */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onRefresh}
          disabled={isRefreshing}
          className="p-2.5 hover:bg-blue-500/10 border border-transparent hover:border-blue-500/20 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          title="Refresh"
        >
          <RefreshCw className={`w-5 h-5 text-gray-400 hover:text-blue-400 transition-colors ${isRefreshing ? 'animate-spin' : ''}`} />
        </motion.button>

        {/* Add Camera */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onAddCamera}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-white text-sm flex items-center gap-2 shadow-lg shadow-blue-900/20 transition-all font-medium"
        >
          <Plus className="w-4 h-4" />
          Add Camera
        </motion.button>
      </div>
    </div>
  );
}