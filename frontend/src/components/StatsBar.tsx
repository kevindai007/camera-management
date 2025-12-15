import { Camera } from '../types';
import { motion } from 'motion/react';
import { Wifi, WifiOff, AlertCircle, Camera as CameraIcon } from 'lucide-react';

interface StatsBarProps {
  cameras: Camera[];
}

export function StatsBar({ cameras }: StatsBarProps) {
  const total = cameras.length;
  const online = cameras.filter(c => c.status === 'online').length;
  const offline = cameras.filter(c => c.status === 'offline').length;
  const error = cameras.filter(c => c.status === 'error').length;

  const stats = [
    {
      label: 'Total Cameras',
      value: total,
      icon: CameraIcon,
      color: 'text-blue-400',
      bgGlow: 'bg-blue-500/10',
      borderGlow: 'border-blue-500/20',
    },
    {
      label: 'Online',
      value: online,
      icon: Wifi,
      color: 'text-emerald-400',
      bgGlow: 'bg-emerald-500/10',
      borderGlow: 'border-emerald-500/20',
    },
    {
      label: 'Offline',
      value: offline,
      icon: WifiOff,
      color: 'text-slate-400',
      bgGlow: 'bg-slate-500/10',
      borderGlow: 'border-slate-500/20',
    },
    {
      label: 'Error',
      value: error,
      icon: AlertCircle,
      color: 'text-rose-400',
      bgGlow: 'bg-rose-500/10',
      borderGlow: 'border-rose-500/20',
    },
  ];

  return (
    <div className="grid grid-cols-4 gap-4">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className={`glass-card px-5 py-4 hover:shadow-xl hover:border-white/30 transition-all duration-300 group relative overflow-hidden`}
        >
          {/* Glow effect on hover */}
          <div className={`absolute inset-0 ${stat.bgGlow} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />
          
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wider m-0">
                {stat.label}
              </p>
              <p className={`text-3xl mt-2 m-0 ${stat.color} font-semibold`}>
                {stat.value}
              </p>
            </div>
            <div className={`p-3 rounded-xl ${stat.bgGlow} border ${stat.borderGlow} group-hover:scale-110 transition-transform duration-300`}>
              <stat.icon className={`w-6 h-6 ${stat.color}`} />
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}