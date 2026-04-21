System Architecture:

React Form → Data (JSON)
        ↓
Gemini API → generates structured content and summary
        ↓
Application Layer → generates PDF using html2pdf

Rules:
- Gemini should NOT generate PDF
- Gemini only processes and enhances data
- PDF generation must be handled in frontend/backend