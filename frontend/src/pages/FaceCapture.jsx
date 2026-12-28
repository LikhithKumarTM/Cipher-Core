
import { useEffect, useRef, useState } from "react";

export default function FaceCapture({ onCapture }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [error, setError] = useState("");
  const [cameraOn, setCameraOn] = useState(false);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function startCamera() {
    setError("");

    try {
      // Uses the device's built-in/front-facing camera.
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setCameraOn(true);
    } catch (err) {
      setError(
        err.name === "NotAllowedError"
          ? "Camera permission denied. Allow camera access in your browser."
          : "Cannot access the camera. Check permissions and HTTPS/localhost."
      );
    }
  }

  function captureFace() {
    const video = videoRef.current;

    if (!video || !video.videoWidth || !video.videoHeight) {
      setError("Wait until the camera preview is ready.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // JPEG image encoded as a data URL.
    const image = canvas.toDataURL("image/jpeg", 0.85);
    onCapture?.(image);
    stopCamera();
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraOn(false);
  }

  return (
    <div className="face-capture">
      <h3>Face Verification</h3>

      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        style={{
          width: "100%",
          maxWidth: 420,
          borderRadius: 12,
          background: "#111827",
        }}
      />

      {error && <p role="alert">{error}</p>}

      {!cameraOn ? (
        <button type="button" onClick={startCamera}>
          Open Device Camera
        </button>
      ) : (
        <>
          <button type="button" onClick={captureFace}>
            Capture Face
          </button>
          <button type="button" onClick={stopCamera}>
            Stop Camera
          </button>
        </>
      )}
    </div>
  );
}
