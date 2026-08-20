import { useFileTransfer } from "./hooks/useFileTransfer";

import RoomSetup from "./components/RoomSetup";
import FileDropzone from "./components/FileDropzone";
import ProgressDashboard from "./components/ProgressDashboard";
import TransferHistory from "./components/TransferHistory";
import Spinner from "./components/Spinner";
import ErrorMessage from "./components/ErrorMessage";

function App() {
  const {
    status,
    errorMessage,
    setErrorMessage,
    joined,
    joinRoom,
    file,
    setFile,
    isTransferring,
    startTransfer,
    stats,
    history,
  } = useFileTransfer();

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col items-center justify-center p-4 sm:p-6 font-sans">
      <div className="max-w-lg w-full bg-gray-900 rounded-2xl shadow-2xl overflow-hidden ring-1 ring-gray-800">
        {/* Header Section */}
        <div className="bg-gray-800/50 p-6 border-b border-gray-800 text-center">
          <h1 className="text-3xl font-extrabold bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent mb-2">
            File Beam ⚡
          </h1>
          <p className="text-gray-400 text-sm font-medium tracking-wide">
            {status}
          </p>
        </div>
        <ErrorMessage
          message={errorMessage}
          onDismiss={() => setErrorMessage("")}
        />
        <div className="p-5 sm:p-8">
          {!joined ? (
            <RoomSetup onJoin={joinRoom} />
          ) : (
            <div className="flex flex-col items-center space-y-6 w-full">
              <FileDropzone
                file={file}
                setFile={setFile}
                isTransferring={isTransferring}
                setErrorMessage={setErrorMessage}
              />

              <button
                onClick={startTransfer}
                disabled={!file || isTransferring}
                className={`w-full font-bold py-3 px-4 rounded-xl transition-all duration-300 active:scale-[0.98] shadow-lg ${
                  file && !isTransferring
                    ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/30"
                    : "bg-gray-800 text-gray-500 cursor-not-allowed shadow-none"
                }`}
              >
                {isTransferring ? (
                  <span className="flex items-center justify-center">
                    <Spinner />
                    Transfer in Progress...
                  </span>
                ) : (
                  "Beam File ⚡"
                )}
              </button>

              <ProgressDashboard
                stats={stats}
                isTransferring={isTransferring}
              />
            </div>
          )}
        </div>
      </div>
      <TransferHistory history={history} />
    </div>
  );
}

export default App;
