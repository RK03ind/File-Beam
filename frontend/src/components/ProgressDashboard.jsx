export default function ProgressDashboard({ stats, isTransferring }) {
  if (!isTransferring && stats.progress !== 100) return null;

  return (
    <div className="w-full bg-gray-950 rounded-xl p-5 border border-gray-800">
      <div className="flex justify-between items-end mb-2">
        <span className="text-sm font-semibold text-gray-300">
          Transfer Progress
        </span>
        <span className="text-2xl font-black text-indigo-400">
          {stats.progress}%
        </span>
      </div>

      <div className="w-full bg-gray-900 rounded-full h-3 mb-6 ring-1 ring-inset ring-gray-800 overflow-hidden">
        <div
          className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full rounded-full transition-all duration-300 ease-out"
          style={{ width: `${stats.progress}%` }}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gray-900 p-3 rounded-lg border border-gray-800">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">
            Speed
          </p>
          <p className="font-mono text-gray-200 font-medium">{stats.speed}</p>
        </div>
        <div className="bg-gray-900 p-3 rounded-lg border border-gray-800">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">
            Time Left
          </p>
          <p className="font-mono text-gray-200 font-medium">{stats.eta}</p>
        </div>
      </div>
    </div>
  );
}
