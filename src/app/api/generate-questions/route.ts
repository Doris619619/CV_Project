import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { PDFParse } from "pdf-parse";
import { NextResponse } from "next/server";

import { generateInterviewQuestions } from "@/lib/clod";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
let pdfWorkerReady: Promise<void> | null = null;

async function ensurePdfWorker() {
  if (!pdfWorkerReady) {
    pdfWorkerReady = Promise.resolve().then(() => {
      const workerUrl = pathToFileURL(
        join(process.cwd(), "node_modules", "pdfjs-dist", "legacy", "build", "pdf.worker.mjs"),
      ).href;

      PDFParse.setWorker(workerUrl);
    });
  }

  await pdfWorkerReady;
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("resume");
    const jobDescription = formData.get("jobDescription");
    const language = formData.get("language");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please upload a resume PDF." }, { status: 400 });
    }

    if (file.size === 0) {
      return NextResponse.json({ error: "The uploaded PDF is empty." }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json({ error: "PDF must be 10MB or smaller." }, { status: 400 });
    }

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      return NextResponse.json({ error: "Only PDF files are supported." }, { status: 400 });
    }

    await ensurePdfWorker();

    const parser = new PDFParse({
      data: new Uint8Array(await file.arrayBuffer()),
    });

    const parsedPdf = await parser.getText();
    const resumeText = parsedPdf.text?.trim();
    await parser.destroy();

    if (!resumeText) {
      return NextResponse.json(
        { error: "Could not extract text from the uploaded PDF." },
        { status: 400 },
      );
    }

    const questions = await generateInterviewQuestions({
      resumeText,
      jobDescription: typeof jobDescription === "string" ? jobDescription : undefined,
      language: language === "zh" ? "zh" : "en",
    });

    return NextResponse.json({ questions });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unexpected error while generating questions.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
