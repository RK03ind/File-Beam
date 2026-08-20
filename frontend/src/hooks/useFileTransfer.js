/* eslint-disable react-hooks/purity */
/* eslint-disable no-useless-assignment */
import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import { BACKEND_URL, CHUNK_SIZE, BUFFER_THRESHOLD } from "../utils/constants";
import { formatBytes, formatDuration } from "../utils/formatters";

// Initialize the socket connection outside the hook so it doesn't re-create on every render
const socket = io(BACKEND_URL, { autoConnect: false });

export const useFileTransfer = () => {
  const activeRoomId = useRef("");
  const [joined, setJoined] = useState(false);
  const [status, setStatus] = useState("Disconnected");
  const [file, setFile] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");

  const [stats, setStats] = useState({
    progress: 0,
    speed: "0 B/s",
    eta: "--:--",
  });
  const [isTransferring, setIsTransferring] = useState(false);
  const [history, setHistory] = useState([]);

  // Internal Refs (Not exposed to UI)
  const transferStartTime = useRef(0);
  const peerConnection = useRef(null);
  const dataChannel = useRef(null);
  const receiveBuffer = useRef([]);
  const receivedSize = useRef(0);
  const incomingFileInfo = useRef(null);

  const lastTime = useRef(Date.now());
  const lastBytes = useRef(0);

  // --- MATH & TIMING ---
  const updateTransferStats = (currentBytes, totalBytes) => {
    const now = Date.now();
    const timeDiff = now - lastTime.current;

    if (timeDiff > 150 || currentBytes === totalBytes) {
      const bytesDiff = currentBytes - lastBytes.current;
      const bytesPerSec = (bytesDiff / timeDiff) * 1000;

      let speedStr = "0 B/s";
      if (bytesPerSec >= 1024 * 1024)
        speedStr = (bytesPerSec / (1024 * 1024)).toFixed(1) + " MB/s";
      else if (bytesPerSec >= 1024)
        speedStr = (bytesPerSec / 1024).toFixed(1) + " KB/s";

      const remainingBytes = totalBytes - currentBytes;
      const etaSeconds =
        bytesPerSec > 0 ? Math.ceil(remainingBytes / bytesPerSec) : 0;
      let etaStr = "--:--";

      if (currentBytes < totalBytes) {
        if (etaSeconds > 60) {
          etaStr = `${Math.floor(etaSeconds / 60)}m ${etaSeconds % 60}s`;
        } else {
          etaStr = `${etaSeconds}s`;
        }
      } else {
        etaStr = "Done";
        speedStr = "0 B/s";
      }

      setStats({
        progress: Math.round((currentBytes / totalBytes) * 100),
        speed: speedStr,
        eta: etaStr,
      });

      lastTime.current = now;
      lastBytes.current = currentBytes;
    }
  };

  const logTransfer = (fileName, fileSize, direction) => {
    const totalTimeMs = Date.now() - transferStartTime.current;
    const avgBytesPerSec = fileSize / (totalTimeMs / 1000);

    setHistory((prev) => [
      {
        id: Date.now(),
        name: fileName,
        size: formatBytes(fileSize),
        direction,
        timeTaken: formatDuration(totalTimeMs),
        avgSpeed: formatBytes(avgBytesPerSec) + "/s",
      },
      ...prev,
    ]);
  };

  // --- WEBRTC SETUP ---
  const createPeerConnection = () => {
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        {
          urls: "turn:global.relay.metered.ca:80",
          username: import.meta.env.VITE_TURN_USERNAME,
          credential: import.meta.env.VITE_TURN_PASSWORD,
        },
        {
          urls: "turn:global.relay.metered.ca:80?transport=tcp",
          username: import.meta.env.VITE_TURN_USERNAME,
          credential: import.meta.env.VITE_TURN_PASSWORD,
        },
        {
          urls: "turn:global.relay.metered.ca:443",
          username: import.meta.env.VITE_TURN_USERNAME,
          credential: import.meta.env.VITE_TURN_PASSWORD,
        },
        {
          urls: "turns:global.relay.metered.ca:443?transport=tcp",
          username: import.meta.env.VITE_TURN_USERNAME,
          credential: import.meta.env.VITE_TURN_PASSWORD,
        },
      ],
    });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("ice-candidate", {
          roomId: activeRoomId.current,
          candidate: event.candidate,
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        setStatus("Peers Connected Securely");
        setErrorMessage("");
      } else if (pc.connectionState === "disconnected") {
        setStatus("Peer Disconnected. Trying to Reconnect...");
      } else if (pc.connectionState === "failed") {
        setStatus("Peer Disconnected");
        setErrorMessage(
          "Connection lost. The other peer disconnected or lost internet.",
        );
        setIsTransferring(false);
        receiveBuffer.current = [];
        receivedSize.current = 0;
        setStats({ speed: "0 B/s", eta: "--:--", progress: 0 });
      }
    };

    pc.ondatachannel = (event) => setupDataChannel(event.channel);
    peerConnection.current = pc;
    return pc;
  };

  const setupDataChannel = (channel) => {
    channel.binaryType = "arraybuffer";
    channel.onopen = () => setStatus("Ready to share files.");
    channel.onclose = () => setStatus("Data Channel Closed.");

    channel.onmessage = (event) => {
      if (typeof event.data === "string") {
        const message = JSON.parse(event.data);
        if (message.type === "meta") {
          incomingFileInfo.current = message;
          receiveBuffer.current = [];
          receivedSize.current = 0;
          setIsTransferring(true);
          setStats({ progress: 0, speed: "Calculating...", eta: "..." });

          lastTime.current = Date.now();
          lastBytes.current = 0;
          transferStartTime.current = Date.now();

          setStatus(`Receiving: ${message.name}`);
        } else if (message.type === "EOF") {
          const blob = new Blob(receiveBuffer.current);
          const downloadUrl = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = downloadUrl;
          a.download = incomingFileInfo.current.name;
          a.click();
          URL.revokeObjectURL(downloadUrl);

          setStatus("Transfer Complete!");
          setIsTransferring(false);
          setStats((prev) => ({
            ...prev,
            progress: 100,
            eta: "Done",
            speed: "0 B/s",
          }));
          logTransfer(
            incomingFileInfo.current.name,
            incomingFileInfo.current.size,
            "Received",
          );
        }
      } else {
        receiveBuffer.current.push(event.data);
        receivedSize.current += event.data.byteLength;
        updateTransferStats(
          receivedSize.current,
          incomingFileInfo.current.size,
        );
      }
    };
    dataChannel.current = channel;
  };

  const initiateCall = async () => {
    const pc = createPeerConnection();
    const channel = pc.createDataChannel("fileTransfer");
    setupDataChannel(channel);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socket.emit("offer", { roomId: activeRoomId.current, offer });
  };

  const handleIncomingOffer = async (offer) => {
    const pc = createPeerConnection();
    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    socket.emit("answer", { roomId: activeRoomId.current, answer });
  };

  // --- ACTIONS EXPOSED TO UI ---
  const joinRoom = (roomId) => {
    if (roomId.trim() !== "") {
      activeRoomId.current = roomId;
      socket.emit("join-room", roomId);
      setJoined(true);
      setStatus("Waiting for peer to join...");
    }
  };

  const startTransfer = () => {
    setErrorMessage("");

    const isConnected = peerConnection.current?.connectionState === "connected";
    const isChannelOpen = dataChannel.current?.readyState === "open";

    if (!isConnected || !isChannelOpen) {
      setErrorMessage(
        "Cannot send: No peer is currently connected to this room.",
      );
      return;
    }

    if (!file) {
      setErrorMessage("Please select a file to send first.");
      return;
    }

    setStatus(`Sending: ${file.name}`);
    setIsTransferring(true);
    lastTime.current = Date.now();
    lastBytes.current = 0;
    transferStartTime.current = Date.now();

    dataChannel.current.send(
      JSON.stringify({
        type: "meta",
        name: file.name,
        size: file.size,
        fileType: file.type,
      }),
    );

    let offset = 0;
    dataChannel.current.bufferedAmountLowThreshold = BUFFER_THRESHOLD * 0.8;

    // 1. Open the direct OS pipeline (Web Streams API)
    const stream = file.stream();
    const reader = stream.getReader();

    const WEBRTC_MAX_MESSAGE_SIZE = Math.min(
      peerConnection.current.sctp?.maxMessageSize ?? 16 * 1024,
      CHUNK_SIZE,
    );
    console.log(WEBRTC_MAX_MESSAGE_SIZE);
    const streamToWebRTC = async () => {
      try {
        while (true) {
          // Safety Check: Stop reading if the connection dies
          if (peerConnection.current?.connectionState !== "connected") {
            await reader.cancel("Peer disconnected");
            break;
          }

          // 2. Pull the raw binary from the OS via Web Streams
          const { done, value } = await reader.read();

          if (done) {
            // Transfer finished smoothly
            dataChannel.current.send(JSON.stringify({ type: "EOF" }));
            setStatus("Transfer Complete!");
            setIsTransferring(false);
            logTransfer(file.name, file.size, "Sent");
            break;
          }

          // 3. The Zero-Copy Slicer
          // The OS might hand us 2MB at once. We slice it into safe 256KB views.
          let chunkOffset = 0;
          while (chunkOffset < value.byteLength) {
            // 4. The Backpressure Brake
            if (dataChannel.current.bufferedAmount > BUFFER_THRESHOLD) {
              await new Promise((resolve, reject) => {
                const channel = dataChannel.current;
                const cleanup = () => {
                  channel.onbufferedamountlow = null;
                  channel.onclose = null;
                };
                channel.onbufferedamountlow = () => {
                  cleanup();
                  resolve();
                };
                channel.onclose = () => {
                  cleanup();
                  reject(new Error("Channel closed mid-transfer"));
                };
                channel.onerror = (e) => {
                  cleanup();
                  reject(e);
                };
              });
            }

            // Calculate slice boundaries
            const end = Math.min(
              chunkOffset + WEBRTC_MAX_MESSAGE_SIZE,
              value.byteLength,
            );

            // .subarray() is zero-copy! It points to the exact same RAM address.
            const chunk = value.subarray(chunkOffset, end);

            // Fire into the socket
            dataChannel.current.send(chunk);

            chunkOffset = end;
            offset += chunk.byteLength;
            updateTransferStats(offset, file.size);
          }
        }
      } catch (error) {
        console.error("Web Streams Pipeline crashed:", error);
        setErrorMessage(
          "Transfer failed. Check the console for exact details.",
        );
        setIsTransferring(false);
        setStats({ speed: "0 B/s", eta: "--:--", progress: 0 });
        if (dataChannel.current?.readyState === "open") {
          dataChannel.current.send(JSON.stringify({ type: "cancel" }));
        }
      }
    };

    // Ignite the pipeline
    streamToWebRTC();
  };

  // --- SOCKET LIFECYCLE ---
  useEffect(() => {
    socket.connect();
    socket.on("connect", () => setStatus("Connected to Server"));
    socket.on("user-joined", async () => {
      setStatus("Peer joined! Handshaking...");
      await initiateCall();
    });

    socket.on("room-full", () => {
      setErrorMessage("Room is full. Please try joining another room.");
      setStatus("Room Full");
      setJoined(false);
    });

    socket.on("peer-left", () => {
      setStatus("Peer Disconnected");
      setErrorMessage("Connection lost. The other peer left the room.");
      setIsTransferring(false);
      if (peerConnection.current) peerConnection.current.close();
      receiveBuffer.current = [];
      receivedSize.current = 0;
      setStats({ speed: "0 B/s", eta: "--:--", progress: 0 });
    });

    socket.on("offer", async (data) => {
      setStatus("Accepting connection...");
      await handleIncomingOffer(data.offer);
    });

    socket.on("answer", async (data) => {
      const pc = peerConnection.current;
      if (pc && pc.signalingState === "have-local-offer") {
        await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
      }
    });

    socket.on("ice-candidate", async (data) => {
      const pc = peerConnection.current;
      if (pc && pc.remoteDescription && pc.remoteDescription.type) {
        await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
      }
    });

    return () => {
      socket.off("connect");
      socket.off("user-joined");
      socket.off("peer-left");
      socket.off("offer");
      socket.off("answer");
      socket.off("ice-candidate");
      socket.off("room-full");
      socket.disconnect();
      if (peerConnection.current) peerConnection.current.close();
    };
  }, []);

  // --- THE EXPORT CONTRACT ---
  return {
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
  };
};
