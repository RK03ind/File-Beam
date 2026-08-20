import { useState } from "react";

export default function FileDropzone({
  file,
  setFile,
  isTransferring,
  setErrorMessage,
}) {
  const [isDragging, setIsDragging] = useState(false);

  return (
    <div className="w-full bg-gray-950 border border-gray-800 rounded-xl p-4 flex flex-col items-center justify-center relative overflow-hidden group">
      <input
        type="file"
        id="file-upload"
        className="hidden"
        onChange={(e) => {
          const selected = e.target.files[0];
          setErrorMessage("");
          if (selected && selected.size > 1024 * 1024 * 1024) {
            setErrorMessage(
              "Warning: Files over 1GB may crash the receiver's browser memory.",
            );
          }
          setFile(selected);
        }}
        disabled={isTransferring}
      />
      <label
        htmlFor="file-upload"
        onDragOver={(e) => {
          e.preventDefault();
          if (!isTransferring) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (isTransferring) return;

          const selected = e.dataTransfer.files[0];
          if (selected) {
            setErrorMessage("");
            if (selected.size > 1024 * 1024 * 1024) {
              setErrorMessage(
                "Warning: Files over 1GB may crash the receiver's browser memory.",
              );
            }
            setFile(selected);
          }
        }}
        className={`w-full flex flex-col items-center justify-center py-10 px-4 sm:px-6 border-2 border-dashed rounded-lg transition-all duration-200 ${
          isTransferring
            ? "border-gray-800 cursor-not-allowed opacity-50"
            : isDragging
              ? "border-indigo-400 bg-indigo-500/10 scale-[1.02] shadow-inner shadow-indigo-500/20"
              : "border-gray-700 hover:border-indigo-500 hover:bg-gray-900/50 cursor-pointer"
        }`}
      >
        <span
          className={`font-medium mb-1 ${isDragging ? "text-indigo-400" : "text-gray-400"}`}
        >
          {isDragging
            ? "Drop it here!"
            : file
              ? "Selected File"
              : "Click or drag a file here"}
        </span>
        <span className="text-lg font-bold text-gray-200 truncate w-full text-center px-2">
          {file ? file.name : "No file chosen"}
        </span>
        {file && (
          <span className="text-xs text-gray-500 mt-2">
            {(file.size / (1024 * 1024)).toFixed(2)} MB
          </span>
        )}
      </label>
    </div>
  );
}
