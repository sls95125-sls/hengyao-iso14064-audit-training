/**
 * 恒耀工業 × 恒耀國際 ISO 14064-1 內稽教育訓練 — 前後台雙向串接 API (Google Apps Script)
 * 目標試算表：ISO14064-1 內稽教育訓練線上測驗成績留存表
 * Spreadsheet ID: 1Ds4ifoJ9HiyzNJ0ApPURbLhdXteeInGAPImaiOlhEuw
 *
 * 支援端點：
 * - GET  ?action=ping                → 連線測試
 * - GET  ?action=history&empId=B3111 → 查詢指定員工作答次數與最高分（跨裝置重考支援）
 * - GET  ?action=dashboard           → 回傳即時統計、未達70分待補考名單與最新成績列表
 * - POST (JSON body)                 → 寫入新測驗成績並自動累加該工號作答次數（含 LockService 防併發）
 */

const SPREADSHEET_ID = '1Ds4ifoJ9HiyzNJ0ApPURbLhdXteeInGAPImaiOlhEuw';
const SHEET_NAME = '測驗成績紀錄';
const PASS_SCORE = 70;

function ensureSheet_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow([
      '提交時間', '公司別', '部門', '員工編號', '姓名',
      '作答次數', '分數', '及格狀態', '答對題數', '錯題編號',
      '作答耗時(秒)', '訓練年度/場次'
    ]);
  }
  return sheet;
}

function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const action = params.action || 'ping';

    if (action === 'ping') {
      return createJsonOutput_({
        ok: true,
        message: 'ISO 14064-1 測驗成績雙向 API 運作正常',
        spreadsheetId: SPREADSHEET_ID,
        sheetName: SHEET_NAME
      });
    }

    const sheet = ensureSheet_();
    const rows = sheet.getDataRange().getValues();

    if (action === 'history' && params.empId) {
      const empId = String(params.empId).trim().toUpperCase();
      let attempts = 0;
      let bestScore = null;
      let lastStatus = '';
      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][3]).trim().toUpperCase() === empId) {
          attempts++;
          const sc = Number(rows[i][6]);
          if (!isNaN(sc) && (bestScore === null || sc > bestScore)) {
            bestScore = sc;
          }
          lastStatus = String(rows[i][7] || '');
        }
      }
      return createJsonOutput_({
        ok: true,
        empId,
        attempts,
        bestScore,
        passed: bestScore !== null && bestScore >= PASS_SCORE,
        lastStatus
      });
    }

    if (action === 'dashboard') {
      const empMap = {};
      const records = [];
      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        const empId = String(r[3] || '').trim().toUpperCase();
        if (!empId) continue;
        const score = Number(r[6] || 0);
        const rec = {
          timestamp: r[0] instanceof Date
            ? Utilities.formatDate(r[0], 'Asia/Taipei', 'yyyy-MM-dd HH:mm:ss')
            : String(r[0] || ''),
          company: String(r[1] || ''),
          department: String(r[2] || ''),
          empId: empId,
          empName: String(r[4] || ''),
          attemptNo: Number(r[5] || 1),
          score: score,
          passStatus: String(r[7] || (score >= PASS_SCORE ? '及格' : '未及格(需重考)')),
          correctText: String(r[8] || ''),
          wrongQuestions: String(r[9] || '無'),
          durationSec: Number(r[10] || 0)
        };
        records.push(rec);

        if (!empMap[empId]) {
          empMap[empId] = {
            empId: empId,
            empName: rec.empName,
            company: rec.company,
            department: rec.department,
            attempts: 0,
            bestScore: -1
          };
        }
        empMap[empId].attempts++;
        if (score > empMap[empId].bestScore) {
          empMap[empId].bestScore = score;
        }
        if (rec.empName && rec.empName !== '未填寫') {
          empMap[empId].empName = rec.empName;
        }
      }

      const uniqueList = Object.keys(empMap).map(k => empMap[k]);
      const passedUsers = uniqueList.filter(u => u.bestScore >= PASS_SCORE);
      const pendingRetake = uniqueList
        .filter(u => u.bestScore < PASS_SCORE)
        .sort((a, b) => a.department.localeCompare(b.department));

      records.reverse(); // 最新在前

      return createJsonOutput_({
        ok: true,
        summary: {
          totalSubmissions: records.length,
          uniqueExaminees: uniqueList.length,
          passedExaminees: passedUsers.length,
          pendingRetakeCount: pendingRetake.length,
          passRatePct: uniqueList.length ? Math.round((passedUsers.length / uniqueList.length) * 1000) / 10 : 0
        },
        pendingRetake: pendingRetake,
        recentRecords: records.slice(0, 100)
      });
    }

    return createJsonOutput_({ ok: true, message: 'Ready' });
  } catch (err) {
    return createJsonOutput_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    const company = String(data.company || '').trim();
    const department = String(data.department || '').trim();
    const empId = String(data.empId || '').trim().toUpperCase();
    const empName = String(data.empName || '').trim() || '未填寫';
    const score = Number(data.score || 0);
    const correctCount = Number(data.correctCount || 0);
    const totalQuestions = Number(data.totalQuestions || 10);
    const wrongQuestions = String(data.wrongQuestions || '無');
    const durationSec = Number(data.durationSec || 0);
    const sessionLabel = String(data.sessionLabel || 'ISO14064-1 內稽教育訓練');

    if (!department || !empId) {
      return createJsonOutput_({ ok: false, error: '缺少必填欄位：部門或員工編號' });
    }

    const sheet = ensureSheet_();
    const existingRows = sheet.getDataRange().getValues();
    let prevAttempts = 0;
    for (let i = 1; i < existingRows.length; i++) {
      if (String(existingRows[i][3]).trim().toUpperCase() === empId) {
        prevAttempts++;
      }
    }

    const attemptNo = prevAttempts + 1;
    const passStatus = score >= PASS_SCORE ? '及格' : '未及格(需重考)';
    const timestamp = Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy-MM-dd HH:mm:ss');

    sheet.appendRow([
      timestamp,
      company,
      department,
      empId,
      empName,
      attemptNo,
      score,
      passStatus,
      correctCount + ' / ' + totalQuestions,
      wrongQuestions,
      durationSec,
      sessionLabel
    ]);

    return createJsonOutput_({
      ok: true,
      timestamp,
      attemptNo,
      score,
      passStatus
    });
  } catch (err) {
    return createJsonOutput_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function createJsonOutput_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
