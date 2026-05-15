// Google Apps Script — Reflection to Google Docs
// 설정: DOC_ID에 저장할 Google Docs 문서 ID 입력
// 배포: 웹앱으로 배포 → "나" 또는 "모든 사용자" 실행 권한 설정

const DOC_ID = "여기에_구글독스_문서_ID_입력";

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const { date, markdown, mode } = data;

    if (!date || !markdown) {
      return respond({ error: "date and markdown required" }, 400);
    }

    const doc = DocumentApp.openById(DOC_ID);
    const body = doc.getBody();

    const modeLabel = mode === "weekend" ? "📘 주말 심층 회고" : "📅 평일 회고";
    const dateWithWeekday = formatDateWithWeekday(date);
    const header = `━━━━━━━━━━━━━━━━━━━━━━\n${modeLabel} — ${dateWithWeekday}\n━━━━━━━━━━━━━━━━━━━━━━\n\n`;

    // 기존 내용 앞에 새 회고 삽입 (항상 최신이 맨 위)
    const insertIndex = 0;

    // 빈 줄 구분자 먼저 삽입 (역순으로 삽입하면 순서 유지됨)
    body.insertParagraph(insertIndex, "\n\n");
    body.insertParagraph(insertIndex, markdown);
    body.insertParagraph(insertIndex, header);

    // 맨 위 헤더 스타일 적용
    const headerPara = body.getChild(insertIndex).asParagraph();
    headerPara.setHeading(DocumentApp.ParagraphHeading.HEADING2);

    doc.saveAndClose();

    return respond({ status: "saved", date, mode });
  } catch (err) {
    return respond({ error: err.message }, 500);
  }
}

function doGet(e) {
  return respond({ status: "ok", message: "Reflection Apps Script is running" });
}

function formatDateWithWeekday(dateStr) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const dateObj = new Date(year, month - 1, day);
  const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
  return `${dateStr} (${weekdays[dateObj.getDay()]})`;
}

function respond(data, code) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
