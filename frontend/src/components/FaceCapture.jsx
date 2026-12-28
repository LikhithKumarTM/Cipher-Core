
import { useCallback, useEffect, useRef, useState } from "react";

const MAX_CAPTURE_COUNT = 3;
const MAX_CAPTURE_WIDTH = 640;
const JPEG_QUALITY = 0.85;

export default function FaceCapture({ onCapture, captureCount = 1 }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const onCaptureRef = useRef(onCapture);
  const operationRef = useRef(false);

  const requiredCount =
    Number.isInteger(captureCount) && captureCount > 0
      ? Math.min(captureCount, MAX_CAPTURE_COUNT)
      : 1;

  const [cameraOn, setCameraOn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [capturedImages, setCapturedImages] = useState([]);
  const [currentImage, setCurrentImage] = useState("");

  useEffect(() => {
    onCaptureRef.current = onCapture;
  }, [onCapture]);

  const notifyParent = useCallback(
    (images) => {
      if (typeof onCaptureRef.current === "function") {
        onCaptureRef.current(
          requiredCount === 1 ? images[0] || "" : [...images]
        );
      }
    },
    [requiredCount]
  );

  const stopCamera = useCallback(() => {
    const stream = streamRef.current;
    streamRef.current = null;

    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraOn(false);
  }, []);

  useEffect(() => {
    return () => {
      const stream = streamRef.current;
      streamRef.current = null;

      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  async function startCamera() {
    if (operationRef.current || loading) return;

    setError("");
    setLoading(true);

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Camera access requires HTTPS or localhost."
        );
      }

      stopCamera();

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      streamRef.current = stream;

      const video = videoRef.current;

      if (!video) {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        throw new Error("Camera preview could not be initialized.");
      }

      video.srcObject = stream;
      await video.play();

      setCameraOn(true);
    } catch (err) {
      stopCamera();

      if (err?.name === "NotAllowedError") {
        setError(
          "Camera permission denied. Allow camera access in browser settings."
        );
      } else if (err?.name === "NotFoundError") {
        setError("No available camera was found.");
      } else if (err?.name === "NotReadableError") {
        setError(
          "The camera is being used by another application. Close it and retry."
        );
      } else {
        setError(err?.message || "Unable to start the camera.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function captureFace() {
    if (operationRef.current) return;

    const video = videoRef.current;

    if (
      !video ||
      video.readyState < 2 ||
      !video.videoWidth ||
      !video.videoHeight
    ) {
      setError("Wait for the camera preview to become ready.");
      return;
    }

    operationRef.current = true;
    setError("");
    setChecking(true);

    try {
      const scale = Math.min(
        1,
        MAX_CAPTURE_WIDTH / video.videoWidth
      );

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);

      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error("Unable to capture the image.");
      }

      context.drawImage(
        video,
        0,
        0,
        canvas.width,
        canvas.height
      );

      const image = canvas.toDataURL("image/jpeg", JPEG_QUALITY);

      if (!image.startsWith("data:image/jpeg;base64,") || image.length < 100) {
        throw new Error("The captured image is invalid. Please try again.");
      }

      const nextImages = [...capturedImages, image].slice(
        0,
        requiredCount
      );

      setCapturedImages(nextImages);
      setCurrentImage(image);
      notifyParent(nextImages);

      if (nextImages.length >= requiredCount) {
        stopCamera();
      }
    } catch (err) {
      setError(err?.message || "Unable to capture the face image.");
    } finally {
      operationRef.current = false;
      setChecking(false);
    }
  }

  async function retakePhoto(index = capturedImages.length - 1) {
    if (loading || checking || index < 0 || index >= capturedImages.length) {
      return;
    }

    const nextImages = capturedImages.slice(0, index);

    setCapturedImages(nextImages);
    setCurrentImage("");
    setError("");
    notifyParent(nextImages);

    await startCamera();
  }

  async function resetCapture() {
    if (loading || checking) return;

    setCapturedImages([]);
    setCurrentImage("");
    setError("");
    notifyParent([]);

    await startCamera();
  }

  const complete = capturedImages.length === requiredCount;

  return (
    <div style={containerStyle}>
      <h2 style={{ marginTop: 0 }}>CipherCore Face Capture</h2>

      <p style={{ color: "#cbd5e1" }}>
        Keep your face centered, clearly visible, and well-lit.
      </p>

      {requiredCount > 1 && (
        <p style={progressStyle}>
          Face captures: {capturedImages.length}/{requiredCount}
        </p>
      )}

      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        aria-label="Live camera preview"
        style={{
          display: cameraOn ? "block" : "none",
          width: "100%",
          maxWidth: "480px",
          borderRadius: "12px",
          background: "#020617",
          border: "1px solid #334155",
        }}
      />

      {currentImage && (
        <div style={previewContainerStyle}>
          <p style={{ color: "#cbd5e1" }}>Captured image</p>
          <img
            src={currentImage}
            alt="Captured face preview"
            style={previewImageStyle}
          />
        </div>
      )}

      {capturedImages.length > 0 && (
        <div style={thumbnailContainerStyle}>
          {capturedImages.map((image, index) => (
            <div key={`${index}-${image.length}`} style={thumbnailStyle}>
              <img
                src={image}
                alt={`Face capture ${index + 1}`}
                style={thumbnailImageStyle}
              />
              <button
                type="button"
                onClick={() => retakePhoto(index)}
                disabled={loading || checking}
                style={secondaryButtonStyle}
              >
                Retake {index + 1}
              </button>
            </div>
          ))}
        </div>
      )}

      {error && (
        <p role="alert" style={errorStyle}>
          {error}
        </p>
      )}

      <div style={buttonContainerStyle}>
        {!cameraOn && !complete && (
          <button
            type="button"
            onClick={startCamera}
            disabled={loading || checking}
            style={primaryButtonStyle}
          >
            {loading ? "Opening Camera..." : "Open Device Camera"}
          </button>
        )}

        {cameraOn && (
          <button
            type="button"
            onClick={captureFace}
            disabled={loading || checking || complete}
            style={primaryButtonStyle}
          >
            {checking ? "Capturing..." : "Capture Face"}
          </button>
        )}

        {complete && (
          <>
            <p role="status" style={successStyle}>
              {requiredCount === 1
                ? "Image captured. You can sign in now."
                : "All face images captured. Registration can continue."}
            </p>

            <button
              type="button"
              onClick={resetCapture}
              disabled={loading || checking}
              style={secondaryButtonStyle}
            >
              Capture Again
            </button>
          </>
        )}
      </div>
    </div>
  );
}

const containerStyle = {
  width: "100%",
  padding: "20px",
  borderRadius: "16px",
  background: "#0b1120",
  color: "#f8fafc",
  boxSizing: "border-box",
};

const progressStyle = {
  color: "#93c5fd",
  fontWeight: 600,
};

const previewContainerStyle = {
  marginTop: "16px",
};

const previewImageStyle = {
  display: "block",
  width: "100%",
  maxWidth: "320px",
  borderRadius: "12px",
  border: "1px solid #334155",
};

const thumbnailContainerStyle = {
  display: "flex",
  flexWrap: "wrap",
  gap: "12px",
  marginTop: "16px",
};

const thumbnailStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "8px",
  width: "120px",
};

const thumbnailImageStyle = {
  width: "120px",
  height: "100px",
  objectFit: "cover",
  borderRadius: "8px",
  border: "1px solid #334155",
};

const buttonContainerStyle = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "12px",
  marginTop: "16px",
};

const primaryButtonStyle = {
  padding: "11px 18px",
  border: "none",
  borderRadius: "8px",
  background: "#2563eb",
  color: "#ffffff",
  fontWeight: 600,
  cursor: "pointer",
};

const secondaryButtonStyle = {
  padding: "8px 12px",
  border: "1px solid #475569",
  borderRadius: "8px",
  background: "#1e293b",
  color: "#f8fafc",
  cursor: "pointer",
};

const errorStyle = {
  color: "#fca5a5",
  marginTop: "12px",
};

const successStyle = {
  color: "#86efac",
  margin: 0,
};
