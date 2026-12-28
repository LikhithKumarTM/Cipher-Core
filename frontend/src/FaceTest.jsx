
import FaceCapture from "./components/FaceCapture";

export default function FaceTest() {
  const handleCapture = (image) => {
    console.log("Face captured. Image data length:", image.length);
    alert("Face captured successfully!");
  };

  return (
    <main style={{ padding: "20px" }}>
      <FaceCapture onCapture={handleCapture} />
    </main>
  );
}
