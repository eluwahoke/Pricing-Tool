import { PDFViewer } from "@react-pdf/renderer";
import QuotePDF from "./QuotePDF";

export default function PDFPreview({ quoteData, setCurrentView }) {

  console.log("QUOTE DATA IN PREVIEW:", quoteData);

  return (
    <div style={{ height: "100vh", width: "100vw", display: "flex", flexDirection: "column" }}>

      <button
        onClick={() => setCurrentView("quotation")}
        style={{ margin: 10, padding: "8px 16px" }}
      >
        Back
      </button>

      <div style={{ flex: 1 }}>
        <PDFViewer width="100%" height="100%">
          <QuotePDF quoteData={quoteData} />
        </PDFViewer>
      </div>

    </div>
  );
}