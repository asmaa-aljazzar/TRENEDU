import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useResource } from "../../hooks/useApi";
import { RequestState } from "../../components/shared/ui";
import { renderCertificate } from "./renderCertificate";

function CertificatePreview({ data }) {
  const [image, setImage] = useState("");
  const [failed, setFailed] = useState(false);
  const [pdfStatus, setPdfStatus] = useState("idle");

  async function downloadPdf() {
    setPdfStatus("pending");
    try {
      const { PDFDocument, PageSizes } = await import("pdf-lib");
      const pdf = await PDFDocument.create();
      const certificate = await pdf.embedPng(image);
      const [height, width] = PageSizes.A4;
      const page = pdf.addPage([width, height]);
      const size = certificate.scaleToFit(width, height);
      page.drawImage(certificate, {
        ...size, x: (width - size.width) / 2, y: (height - size.height) / 2,
      });
      const file = new Blob([await pdf.save()], { type: "application/pdf" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = "TRENEDU-certificate.pdf";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      setPdfStatus("idle");
    } catch {
      setPdfStatus("error");
    }
  }

  useEffect(() => {
    let active = true;
    renderCertificate(data).then(url => {
      if (active) setImage(url);
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, [data]);

  if (failed) return <p role="alert">Could not prepare your certificate. Please reload the page.</p>;
  if (!image) return <p role="status">Preparing your certificate…</p>;
  return <>
    <div className="spread">
      <h1>Course certificate</h1>
      <div className="actions">
        <button type="button" onClick={downloadPdf} disabled={pdfStatus === "pending"}>
          {pdfStatus === "pending" ? "Preparing PDF…" : "Download PDF"}
        </button>
        <a className="button secondary" download="TRENEDU-certificate.png" href={image}>Download PNG</a>
      </div>
    </div>
    {pdfStatus === "error" && <p role="alert">Could not prepare the PDF. Please try again.</p>}
    <img src={image} alt={`TRENEDU certificate of completion awarded to ${data.student} for ${data.course}`}
      style={{ display: "block", width: "100%", margin: "1rem auto", maxWidth: "960px" }} />
  </>;
}

export default function Certificate() {
  const { courseId } = useParams();
  const { state } = useLocation();
  const resource = useResource(`/student/courses/${courseId}/certificate`);
  return <main className="container">
    {state?.fromProfile
      ? <Link className="button secondary" to="/student/profile">← My Profile</Link>
      : <Link className="button secondary" to="/student/my-courses">← My Courses</Link>}
    <RequestState resource={resource}>
      {resource.data && <CertificatePreview key={courseId} data={resource.data} />}
    </RequestState>
  </main>;
}
