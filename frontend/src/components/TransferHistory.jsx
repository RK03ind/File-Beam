import FileIcon from "./FileIcon";

export default function TransferHistory({ history }) {
  if (history.length === 0) return null;

  return (
    <div className="bg-gray-900 rounded-2xl shadow-2xl overflow-hidden ring-1 ring-gray-800 p-6 mt-6 max-w-lg w-full">
      <h2 className="text-lg font-bold text-gray-200 mb-4 flex items-center">
        <span className="bg-indigo-500/20 text-indigo-400 p-1.5 rounded-lg mr-3">
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </span>
        Transfer History
      </h2>

      <div className="space-y-3">
        {history.map((item) => (
          <div
            key={item.id}
            className="bg-gray-950 p-4 rounded-xl border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 overflow-hidden">
              <div
                className={`flex items-center justify-center w-10 h-10 rounded-full shrink-0 ${item.direction === "Sent" ? "bg-emerald-500/10 text-emerald-400" : "bg-blue-500/10 text-blue-400"}`}
              >
                <FileIcon fileName={item.name} className="w-5 h-5" />
              </div>

              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-200 truncate">
                  {item.name}
                </p>
                <div className="flex items-center text-xs text-gray-500 mt-0.5">
                  {item.direction === "Sent" ? (
                    <svg
                      className="w-3 h-3 mr-1 text-emerald-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 10l7-7m0 0l7 7m-7-7v18"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-3 h-3 mr-1 text-blue-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 14l-7 7m0 0l-7-7m7 7V3"
                      />
                    </svg>
                  )}
                  {item.direction} • {item.size}
                </div>
              </div>
            </div>

            <div className="flex sm:flex-col gap-4 sm:gap-0 sm:text-right shrink-0 bg-gray-900 sm:bg-transparent p-2 sm:p-0 rounded-lg">
              <p className="text-xs font-mono text-gray-400">
                <span className="sm:hidden uppercase text-gray-600 mr-2">
                  Time:
                </span>
                {item.timeTaken}
              </p>
              <p className="text-xs font-mono text-indigo-400">
                <span className="sm:hidden uppercase text-gray-600 mr-2">
                  Avg:
                </span>
                {item.avgSpeed}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
