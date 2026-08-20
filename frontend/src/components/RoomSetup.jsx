import { useState } from "react";

export default function RoomSetup({ onJoin }) {
  const [roomIdInput, setRoomIdInput] = useState("");

  const handleJoinRoom = () => {
    if (roomIdInput.trim() !== "") {
      onJoin(roomIdInput);
    }
  };

  return (
    <div className="flex flex-col space-y-5">
      <div>
        <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
          Room Code
        </label>
        <input
          type="text"
          placeholder="e.g. secure-room-99"
          value={roomIdInput}
          onChange={(e) => setRoomIdInput(e.target.value)}
          className="w-full px-4 py-3 bg-gray-950 border border-gray-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all placeholder-gray-600"
        />
      </div>
      <button
        onClick={handleJoinRoom}
        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-indigo-500/30 transition-all active:scale-[0.98]"
      >
        Join Network
      </button>
    </div>
  );
}
